# Workflow table: the order an import runs in

Generated from `web/src/lib/sila/workflow/flows.ts` by `server/test/workflow.test.ts`; do not edit by hand. Each order
says what never happens before what; every walk of every configuration in `server/test/journeys.test.ts` is checked
against them. Sources: docs/build/TRADE-FLOWS.md.

## The orders

| Step | This | Only after | When | Rule |
|---|---|---|---|---|
| S2–S3 | the seller's proforma invoice is in | the supplier accepted the order | a sale, whatever the payment, not a further shipment under a credit on another file | TRADE-FLOWS S2–S3; Incoterms 2020 (the contract of sale comes first) |
| S3–S4 | the seller is asked for its shipping documents | the seller's proforma invoice is in | a sale, whatever the payment, not a further shipment under a credit on another file | TRADE-FLOWS S3; Incoterms 2020; the banks' credit application forms tie the credit to the proforma |
| S5 | the importer's forwarder is asked for the transport document | the seller's proforma invoice is in | a sale, whatever the payment, the importer's forwarder books, not a further shipment under a credit on another file | TRADE-FLOWS S5; Incoterms 2020 A4/B4 |
| P1.1 | the importer's transfer confirmation is in | the seller's proforma invoice is in | paid in advance | TRADE-FLOWS P1.1 |
| P1.1 | the importer says it has paid | the seller's proforma invoice is in | paid in advance | TRADE-FLOWS P1.1 |
| P1.3 | the seller confirms the payment reached it | the importer's transfer confirmation is in, or the importer says it has paid | paid in advance | TRADE-FLOWS P1.2–P1.3 |
| P1.3 | the seller is asked for its shipping documents | the seller confirms the payment reached it | paid in advance | TRADE-FLOWS P1.3 |
| P1.3 | the importer's forwarder is asked for the transport document | the seller confirms the payment reached it | paid in advance, the importer's forwarder books | TRADE-FLOWS P1.3, S5 |
| P4.2 | the importer applies to its bank for the credit | the seller's proforma invoice is in | paid by credit, not a further shipment under a credit on another file | TRADE-FLOWS P4.2; the banks' credit application forms |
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
| P3.3–P3.4 | the documents go to the importer's bank | the importer's bank agrees to handle the collection; the seller gives its collection instruction; the documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); the transport document is in | paid by collection | URC 522 Art. 1(c), 4(a); TRADE-FLOWS P3.3–P3.4 |
| P3.6 | the bank presents the documents to the importer | the documents go to the importer's bank | paid by collection | URC 522 Art. 5, 6 |
| P3.7 | the importer pays, accepts the draft or settles | the bank presents the documents to the importer | paid by collection | URC 522 Art. 7; TRADE-FLOWS P3.7 |
| P3.8 | the bank releases the documents to the importer | the importer pays, accepts the draft or settles | paid by collection, against payment | URC 522 Art. 7(c); TRADE-FLOWS P3.8 |
| P3.8 | the bank releases the documents against the accepted draft | the importer pays, accepts the draft or settles | paid by collection, against acceptance | URC 522 Art. 7; TRADE-FLOWS P3.8 |
| P3.9 | the bank remits the proceeds to the seller | the bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction | paid by collection | URC 522 Art. 16(a); TRADE-FLOWS P3.9 |
| S6 | the exporting country's phytosanitary certificate is in | the permits the goods need before they ship are in | always | Решения КТС № 317, 318: сертификат страны-экспортера по требованиям разрешения на ввоз |
| S6 | the exporting country's veterinary certificate is in | the permits the goods need before they ship are in | always | Решения КТС № 317, 318: сертификат страны-экспортера по требованиям разрешения на ввоз |
| S6 | the seller's shipping documents are in | the seller is asked for its shipping documents | always | TRADE-FLOWS S6, S11 |
| P4.9 | the documents the credit calls for are in | the seller is asked for its shipping documents | paid by credit | UCP 600 Art. 14(c); TRADE-FLOWS P4.9 |
| S5–S8 | the goods are loaded | the seller's proforma invoice is in | a sale, whatever the payment, not a further shipment under a credit on another file | TRADE-FLOWS S3–S8; Incoterms 2020 A4/B4 |
| P4.9 | the goods are loaded | the bank's credit is in | paid by credit | UCP 600 Art. 14(c), 20(a)(ii); TRADE-FLOWS P4.9 |
| P1.3 | the goods are loaded | the seller confirms the payment reached it | paid in advance | TRADE-FLOWS P1.3 |
| S12 | the goods arrive | the goods are loaded | always | TRADE-FLOWS S9–S12 |
| S9 | the transport document is in | the goods are loaded | always | КТМ РФ ст. 142–144; UCP 600 Art. 19–25; TRADE-FLOWS S9 |
| S13 | the delivery order is in | the goods arrive | by sea | КТМ РФ ст. 147; TRADE-FLOWS S12–S13 |
| S13 | the delivery order is in | the bank releases the documents to the importer, or the bank releases the documents against the accepted draft | paid by collection or by credit, a paper bill or an eBL | КТМ РФ ст. 146–148; URC 522 Art. 7(c); UCP 600; TRADE-FLOWS §5 |
| P4.x | the importer's bank issues its shipping guarantee to the carrier | the goods arrive; the transport document is in | a paper bill, the goods taken against the bank's shipping guarantee | КТМ РФ ст. 147; common bank practice; TRADE-FLOWS P4.x |
| S13 | the delivery order is in | the eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform | an eBL | DCSA eBL 3.0 (surrender for delivery); КТМ РФ ст. 146, 160 |
| P4.x | the delivery order is in | the importer's bank issues its shipping guarantee to the carrier | a paper bill, the goods taken against the bank's shipping guarantee | КТМ РФ ст. 147; common bank practice; TRADE-FLOWS P4.x |
| P1.4 | an original bill of lading is in the importer's hands (or the bill is released by telex) | the transport document is in | paid in advance, on open account or nothing (no commercial value), by sea, a paper bill | КТМ РФ ст. 146; TRADE-FLOWS P1.4 |
| P1.5 | the delivery order is in | an original bill of lading is in the importer's hands (or the bill is released by telex), or the importer's bank issues its shipping guarantee to the carrier | paid in advance, on open account or nothing (no commercial value), by sea, a paper bill | КТМ РФ ст. 146–148; TRADE-FLOWS P1.4–P1.5, P2.2 |
| S14 | the broker is told the file is ready to declare | the seller's shipping documents are in | always | ТК ЕАЭС ст. 80 п. 6, 104, 105, 108 п. 3; TRADE-FLOWS S14 |
| S14 | the authorised signatory approves the declaration | the importer's foreign trade contract with its specification is in | a sale, whatever the payment | ТК ЕАЭС ст. 108 п. 1 пп. 1; TRADE-FLOWS S14 |
| S14 | the authorised signatory approves the declaration | the importer signs its broker's appointment for the shipment | always | ТК ЕАЭС ст. 401 |
| S2 | the importer signs its broker's appointment for the shipment | the broker has the file | always | ТК ЕАЭС ст. 401, 405 (the customs representative declares for the person it represents); TRADE-FLOWS S2 |
| S14 | the declaration is prepared | the broker has the file | always | ТК ЕАЭС ст. 83, 401 |
| S14 | the authorised signatory approves the declaration | the seller's shipping documents are in; the transport document is in | always | ТК ЕАЭС ст. 104, 105, 108; TRADE-FLOWS S14 |
| S14 | the authorised signatory approves the declaration | the declaration states everything the law asks of it: the documents give it, or the broker filled it in | always | ТК ЕАЭС ст. 106; Решение КТС № 257, графы 29, 44; the owner, 21 December 2026 |
| S14 | the declaration is filed in the customs system | the authorised signatory approves the declaration | always | ТК ЕАЭС ст. 401; TRADE-FLOWS S14 |
| S15 | customs released the goods | the authorised signatory approves the declaration; the goods arrive | always | ТК ЕАЭС ст. 118 (the goods released once declared and presented); the owner, 6 November |

## Each configuration's chronology

Events on one line follow every line above them that they are ordered after, and may come in either order among
themselves.

- Advance payment; sea, paper bill of lading; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The delivery order is in; The declaration is filed in the customs system; Customs released the goods

- Advance payment; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The delivery order is in; The declaration is filed in the customs system; Customs released the goods

- Advance payment; sea, sea waybill; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The declaration is filed in the customs system; Customs released the goods

- Advance payment; sea, sea waybill; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The declaration is filed in the customs system; Customs released the goods

- Advance payment; sea, eBL; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The declaration is filed in the customs system; Customs released the goods

- Advance payment; sea, eBL; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The declaration is filed in the customs system; Customs released the goods

- Advance payment; air; the seller books the carriage (C and D terms)
- Advance payment; road; the seller books the carriage (C and D terms)
- Advance payment; rail; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The declaration is filed in the customs system; Customs released the goods

- Advance payment; air; the importer's forwarder books it (E and F terms)
- Advance payment; road; the importer's forwarder books it (E and F terms)
- Advance payment; rail; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer's transfer confirmation is in; The importer says it has paid
4. The seller confirms the payment reached it
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
6. The seller's shipping documents are in; The goods arrive; The transport document is in
7. The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The declaration is filed in the customs system; Customs released the goods

- Open account; sea, paper bill of lading; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The delivery order is in; The declaration is filed in the customs system; Customs released the goods

- Open account; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The delivery order is in; The declaration is filed in the customs system; Customs released the goods

- Open account; sea, sea waybill; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The declaration is filed in the customs system; Customs released the goods

- Open account; sea, sea waybill; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The declaration is filed in the customs system; Customs released the goods

- Open account; sea, eBL; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The declaration is filed in the customs system; Customs released the goods

- Open account; sea, eBL; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The declaration is filed in the customs system; Customs released the goods

- Open account; air; the seller books the carriage (C and D terms)
- Open account; road; the seller books the carriage (C and D terms)
- Open account; rail; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The declaration is filed in the customs system; Customs released the goods

- Open account; air; the importer's forwarder books it (E and F terms)
- Open account; road; the importer's forwarder books it (E and F terms)
- Open account; rail; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The goods are loaded
4. The seller's shipping documents are in; The goods arrive; The transport document is in
5. The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The declaration is filed in the customs system; Customs released the goods

- Documentary collection, documents against payment; sea, paper bill of lading; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller; The delivery order is in

- Documentary collection, documents against payment; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller; The delivery order is in

- Documentary collection, documents against payment; sea, sea waybill; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller

- Documentary collection, documents against payment; sea, sea waybill; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller

- Documentary collection, documents against payment; sea, eBL; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller; The delivery order is in

- Documentary collection, documents against payment; sea, eBL; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller; The delivery order is in

- Documentary collection, documents against payment; air; the seller books the carriage (C and D terms)
- Documentary collection, documents against payment; road; the seller books the carriage (C and D terms)
- Documentary collection, documents against payment; rail; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller

- Documentary collection, documents against payment; air; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against payment; road; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against payment; rail; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents to the importer
9. The bank remits the proceeds to the seller

- Documentary collection, documents against acceptance; sea, paper bill of lading; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft
9. The delivery order is in

- Documentary collection, documents against acceptance; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft
9. The delivery order is in

- Documentary collection, documents against acceptance; sea, sea waybill; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft

- Documentary collection, documents against acceptance; sea, sea waybill; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft

- Documentary collection, documents against acceptance; sea, eBL; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft
9. The delivery order is in

- Documentary collection, documents against acceptance; sea, eBL; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft
9. The delivery order is in

- Documentary collection, documents against acceptance; air; the seller books the carriage (C and D terms)
- Documentary collection, documents against acceptance; road; the seller books the carriage (C and D terms)
- Documentary collection, documents against acceptance; rail; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft

- Documentary collection, documents against acceptance; air; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against acceptance; road; the importer's forwarder books it (E and F terms)
- Documentary collection, documents against acceptance; rail; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The importer names its bank; The documents that go to the bank are in (a paper the bank doesn't take goes to the importer direct); The bank releases the documents to the importer, or the accepted draft is paid, at maturity or before, or the bank releases the documents to the party the seller names, on its instruction; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The importer's bank agrees to handle the collection; The bank remits the proceeds to the seller; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The seller gives its collection instruction; The goods are loaded
4. The transport document is in; The seller's shipping documents are in; The goods arrive
5. The documents go to the importer's bank; The broker is told the file is ready to declare; The authorised signatory approves the declaration
6. The bank presents the documents to the importer; The declaration is filed in the customs system; Customs released the goods
7. The importer pays, accepts the draft or settles
8. The bank releases the documents against the accepted draft

- Letter of credit; sea, paper bill of lading; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer
11. The delivery order is in

- Letter of credit; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer
11. The delivery order is in

- Letter of credit; sea, sea waybill; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer

- Letter of credit; sea, sea waybill; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer

- Letter of credit; sea, eBL; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer
11. The delivery order is in

- Letter of credit; sea, eBL; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer
11. The delivery order is in

- Letter of credit; air; the seller books the carriage (C and D terms)
- Letter of credit; road; the seller books the carriage (C and D terms)
- Letter of credit; rail; the seller books the carriage (C and D terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer

- Letter of credit; air; the importer's forwarder books it (E and F terms)
- Letter of credit; road; the importer's forwarder books it (E and F terms)
- Letter of credit; rail; the importer's forwarder books it (E and F terms)

1. The supplier accepted the order; The permits the goods need before they ship are in; The importer's foreign trade contract with its specification is in; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The seller's proforma invoice is in; The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The importer applies to its bank for the credit
4. The bank's credit is in
5. The seller is asked for its shipping documents; The importer's forwarder is asked for the transport document; The importer asks its bank to amend the credit; The importer asks its bank to cancel the credit; The goods are loaded
6. The documents the credit calls for are in; The transport document is in; The bank's amendment to the credit is in; The bank sends the credit's cancellation to the seller; The seller's shipping documents are in; The goods arrive
7. The documents go to the importer's bank; The seller accepts or rejects the amendment; The seller agrees to cancel the credit, or keeps it; The bank records the credit cancelled or standing; The broker is told the file is ready to declare; The authorised signatory approves the declaration
8. The bank finds the presentation complying; The file closes on its credit's cancellation; The declaration is filed in the customs system; Customs released the goods
9. The importer pays, accepts the draft or settles
10. The bank releases the documents to the importer

- No commercial value; sea, paper bill of lading; the seller books the carriage (C and D terms)
- No commercial value; sea, paper bill of lading; the importer's forwarder books it (E and F terms)

1. The permits the goods need before they ship are in; The seller is asked for its shipping documents; The goods are loaded; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The seller's shipping documents are in; The goods arrive; The transport document is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. An original bill of lading is in the importer's hands (or the bill is released by telex); The broker is told the file is ready to declare; The authorised signatory approves the declaration
4. The delivery order is in; The declaration is filed in the customs system; Customs released the goods

- No commercial value; sea, sea waybill; the seller books the carriage (C and D terms)
- No commercial value; sea, sea waybill; the importer's forwarder books it (E and F terms)

1. The permits the goods need before they ship are in; The seller is asked for its shipping documents; The goods are loaded; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The seller's shipping documents are in; The goods arrive; The transport document is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
4. The declaration is filed in the customs system; Customs released the goods

- No commercial value; sea, eBL; the seller books the carriage (C and D terms)
- No commercial value; sea, eBL; the importer's forwarder books it (E and F terms)

1. The permits the goods need before they ship are in; The seller is asked for its shipping documents; The goods are loaded; The eBL was surrendered for the goods, or the eBL was switched to paper originals, or no eBL is held on Sila: attached as a document, or on another platform; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The seller's shipping documents are in; The goods arrive; The transport document is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The delivery order is in; The broker is told the file is ready to declare; The authorised signatory approves the declaration
4. The declaration is filed in the customs system; Customs released the goods

- No commercial value; air; the seller books the carriage (C and D terms)
- No commercial value; air; the importer's forwarder books it (E and F terms)
- No commercial value; road; the seller books the carriage (C and D terms)
- No commercial value; road; the importer's forwarder books it (E and F terms)
- No commercial value; rail; the seller books the carriage (C and D terms)
- No commercial value; rail; the importer's forwarder books it (E and F terms)

1. The permits the goods need before they ship are in; The seller is asked for its shipping documents; The goods are loaded; The broker has the file; The declaration states everything the law asks of it: the documents give it, or the broker filled it in
2. The exporting country's phytosanitary certificate is in; The exporting country's veterinary certificate is in; The seller's shipping documents are in; The goods arrive; The transport document is in; The importer signs its broker's appointment for the shipment; The declaration is prepared
3. The broker is told the file is ready to declare; The authorised signatory approves the declaration
4. The declaration is filed in the customs system; Customs released the goods
