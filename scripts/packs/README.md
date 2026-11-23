# Manual-run document packs

The PDFs the owner (or a tester) uploads by hand on the site, one pack per request. `kit.cjs` makes every pack the same
way and refuses one that misses a part:

- `README.md`: the site, the parties (the owner's own companies on the site unless asked otherwise), the supplier with
  its bank, then one section per shipment: goods, shipment, transport, opening the file, payment, the planted defect,
  other documents.
- One folder per shipment (`10-door-hardware-sea-advance-payment`), holding:
  - `00 What to select.pdf`: "New shipment, as {importer}" (each step's question and the answer to pick), "When Sila
    asks later" (numbers and choices asked after opening, and what differs on the site before a release), "Who uploads
    which file", "What Sila should catch";
  - the documents numbered in the order they are sent (`01 Proforma invoice.pdf`), a planted
    `(DEFECT - what is wrong)` beside its `(corrected)`.

Container numbers, air waybill numbers and IBANs carry valid check digits. The answers in the select sheet are the
screens' own words (`web/src/components/sila/new-shipment.tsx`); check them against the code when a screen changes.

    node scripts/packs/vas-10-11.cjs <out dir>     # writes <out dir> and <out dir>.zip

A pack can be in Arabic, for someone working on Sila in Arabic (\`select.rtl\`): its papers print right to left
(\`rtl\` in a document's spec, \`web/tests/e2e-live/scenario/docs.cjs\`), its select sheet is "00 ما تختارونه - What to
select.pdf" with the same four sections in Arabic, and a defect is "(خطأ - …)" beside its "(مصحح)".

Every pack is replayed through Sila's rules (\`server/test/packs-*.test.ts\`): each shipment opened as its select sheet
says, each document sent with what the sheet has the sender type, the planted defect caught by the check the sheet
names, the corrected copy clearing it, nothing else failing. A pack whose replay fails doesn't go out.

| Pack | Parties | Shipments |
|---|---|---|
| `vas-12-16.cjs` | Tawfiq & co → Vas & co, Vas imports, Sila Test Bank | 12 routers by air, open account (Roskomnadzor's type approval missing a model); 13 frozen chicken by sea, paid on the buyer's word (the health certificate names another batch); 14 Saudi-made goods by road, CT-1 certificate of origin, an inspection company asked by e-mail (no producer named); 15 air conditioners by sea, documents against payment through Sila Test Bank (the G-mark expired); 16 cookware by sea, paid in advance (the transfer to another account) |
| `nour-17-19.cjs` (Arabic) | Nour test supplier → Nour Trading Co, its brokerage | 17 Qassim dates by road, open account, in riyals (the consignment note short 50 cartons); 18 chairs and sofas by sea, paid on the buyer's word (the container's check digit); 19 perfumes by air (an invoice without batches and dates, refused) |
| `nour-20-22.cjs` (Arabic) | Nour test supplier → Nour Trading Co, its brokerage, Nour shipping (the agent; the line that issues the eBL), Sila's test bank by its link | Three steps of difficulty: 20 (easy) food containers by sea, open account (line 2 of the invoice, its digits swapped); 21 (medium) long-life milk by sea, documents against payment through the bank, a paper bill to the shipper's order (the health certificate names last month's batch); 22 (hard) kitchen cabinets by sea under the bank's letter of credit, an eBL issued in Sila (the insurance dated after loading: the bank refuses, the supplier corrects it and presents again) |
| `nour-23-32.cjs` (Arabic) | Nour test supplier → Nour Trading Co, its brokerage, Nour shipping (agent; the line that issues the eBL in 31), Sila's test bank by its link | Ten, two easy then harder, on the builders of 17 to 22 and the facts in `nour-23-32-data.cjs`: 23 tissues by road, paid in advance (the invoice's Incoterm); 24 car parts by air, open account (the air waybill's weight); 25 stationery made in China on a sea waybill (its consignee); 26 pasta by sea, D/A (the health certificate dated after loading); 27 shampoo by air, paid in advance by transfer (one batch without its analysis); 28 used Japanese cars from Saudi stock by road (a car over ten years); 29 water heaters under a credit with a trust receipt (the bill to the shipper's order); 30 frozen chicken by sea, D/P (an expiry before arrival); 31 tiles under a credit (eUCP), a trust receipt and an eBL (the invoice over the credit); 32 Chinese chairs from Saudi stock under a credit, with a shipping guarantee (the credit's number on the invoice) |
| `vas-10-11.cjs` | Tawfiq & co → Vas & co, Vas imports | Chinese door hardware from the seller's Saudi stock (the Saudi import declaration, duty paid at first entry): 10 by sea, paid in advance, the invoice giving origin, packages, weights and marks (Customs Instruction 43/2024); 11 by road, open account, the invoice giving none of them |
| `nour-33-42.cjs` (Arabic) | Nour test supplier → Nour Trading Co, its brokerage, Nour shipping, Sila's test bank by its link | Ten more, on the facts in `nour-33-42-data.cjs`: 33 bed linen by sea, a telex release (the invoice's price against the proforma); 34 handbags by air, CIP (the air waybill's check digit); 35 rugs by road, DDP, the supplier naming the brokerage (an invoice number used before); 36 irons by sea, FOB, paid in advance (the G-mark expiring before arrival); 37 gypsum boards in two trucks (the second over the invoice); 38 routers by air from China (Roskomnadzor's approval missing a model); 39 rebar in bulk under a credit (the bill naming no charter party); 40 kitchenware on a FIATA multimodal bill under a credit (the invoice to another company); 41 plastic bags, D/P, an eBL (a general certificate of origin); 42 steel doors in two sailings under one credit (the second invoice over what is left) |
| `nour-43-47.cjs` (Arabic) | Nour test supplier → Nour Trading Co, its brokerage, Nour shipping, Sila's test bank by its link | Five on the exception runs, on the facts in `nour-43-47-data.cjs`: 43 glassware by air from China (made in Vietnam on the invoice, China on the file); 44 aluminium foil by road (a packing list nobody asked for, 800 kg under); 45 cookware and tea sets on a sea waybill, paid in advance (the tea sets' code on the invoice); 46 sanitaryware under a credit (the bill to the shipper's order, refused; the brokerage asks the importer, the importer the supplier); 47 office furniture under a credit (its latest day to ship before the sailing: an amendment declined, then issued and accepted) |
| `vas-48-52.cjs` | Tawfiq & co → Vas & co, Vas imports, Sila Test Bank | Five on the exception runs, on the facts in `vas-48-52-data.cjs`: 48 sunglasses and flasks by air (the flasks' code on the invoice); 49 PVC pipes by road (a packing list nobody asked for, 50 bundles over); 50 towels by sea, D/P (made in Pakistan on the invoice, India on the file); 51 tableware under a credit (another credit's number on the invoice, refused; Vas imports asks Vas & co, Vas & co adds it to Tawfiq & co's correction); 52 luggage by air under a credit (its latest day to ship before the flight: an amendment declined, then issued and accepted) |
