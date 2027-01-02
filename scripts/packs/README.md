# Run packs

Document packs for running Sila by hand, shipment by shipment, with every party's window open: what to choose when the
file opens, the documents each party uploads in the order they are sent, and the planted defects Sila must catch.

    node scripts/packs/ru-01-05.cjs <out dir>            (writes <out dir> and <out dir>.zip)
    PACK_DAY=2026-12-01 node scripts/packs/ru-01-05.cjs <out dir>
    PACK_RUN=2 node scripts/packs/ru-01-05.cjs <out dir>  (a second run in the same account)

Sila takes a shipment's own papers once: a second file sending the same invoice, packing list, transport document,
insurance or delivery order is told they were used. `PACK_RUN=2` (3, …) prints the pack with those numbers moved on,
check digits and all, so it runs again in the same account; certificates and registrations keep their numbers, as they
cover more than one shipment in practice.

## What a pack is

A folder with `README.md` (the parties, then a section per shipment) and one folder per shipment holding:

- `00 Что выбрать.pdf`: the new shipment's answers (Новая поставка, от имени …), what Sila asks later, who uploads which
  file, and what Sila should catch;
- the documents, numbered in the order they are sent;
- each planted defect as `NN … (ОШИБКА - …).pdf` beside its `NN … (исправлено).pdf`, uploaded first and then corrected.

`kit.cjs` refuses a pack that misses any of it, and one with a document dated after the day it is printed: Sila takes
no document dated ahead of the day it is sent, so every date is counted from the print day (`PACK_DAY`, else today), and
only the arrivals lie ahead. Move a file's arrival to the day of the run to take it past arrival in one sitting.

## Languages

As the trade issues them (the brokers' own Turkey–Russia files, 1 December 2026): a foreign seller's proforma, invoice and
packing list bilingual, naming the contract, the goods in Russian with their ТН ВЭД codes; a carrier's CMR on the
trilingual form (box 13 the customs post of destination with its code), a СМГС between China and Russia in Chinese and
Russian, a bill of lading or air waybill in English; certificates as their country issues them (a Vietnamese EAV or
phytosanitary certificate in English); a Russian party's papers in Russian or bilingual (the contract, the bank's credit
and demands, the delivery order, conformity documents).

## The packs

- `ru-01-05.cjs`: five imports into Russia by ООО «Балтика Фудс Трейдинг», cleared by ООО «Оазис Таможенный Брокер»
  (the live runs' parties, `web/tests/e2e-live/parties.cjs`): office desks by sea on open account, Wi-Fi routers by air
  paid in advance, towels by road under D/P, black pepper by sea under D/A, LED lamps by rail under a letter of credit. Each
  supplier, forwarder and bank works from its link. Everything in them is made up.
- `user-6-10.cjs`: shipments 6 to 10 of the demo's importer ООО «Горизонт Трейд» (`demo-3.cjs`: its bank АО АКБ
  «Северный капитал», its broker ООО «ВЭД Партнер»), with no planted defect, each run through to release: bed linen by
  road from Turkey under D/P, entering at Верхний Ларс and declared at the Львовский post under customs transit; LED
  lighting by sea to Saint Petersburg and rail under transit to Moscow, on one multimodal bill of lading and a letter of
  credit; Turkish refrigerators released in Belarus and bought from Minsk as goods of the Union (the nearest file to a
  transit through Russia to another member state, which Sila doesn't open); cosmetics by air on open account (ТР ТС
  009/2011 picked at the goods step); rapid flu tests by air paid in advance (the medical device pick). Everything in it
  is made up.
- `ru-17-18.cjs`: the shapes of the real shipments' run (`docs/build/REAL-SHIPMENTS-RUN.md`) with invented parties, run by
  ООО «Оазис Таможенный Брокер» alone for its clients off Sila: 17 a groupage truck from Türkiye under a TIR carnet to the
  Львовский post, CPT, open account, four suppliers with one invoice each and no e-mail, four files on the one truck, every
  document uploaded by the broker; the plates in Cyrillic on the carnet and typed in Latin letters on the CMR, the tractor's
  and the trailer's in one field; one CMR's box 13 naming the Черноголовский post (planted, then corrected); an
  industrial controller under 8537 and a pump under 8413 on one file. 18 one truck, FCA, open account, the file opened
  after the goods left, run to the declaration sheet. Their invoices carry the totals as the table's last row and a line
  running over two rows, a packing list merges one places cell over two lines, the CMR names the consignee in Latin
  letters. Nothing of the real sets is in it; everything is made up.
