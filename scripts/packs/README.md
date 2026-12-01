# Run packs

Document packs for running Sila by hand, shipment by shipment, with every party's window open: what to choose when the
file opens, the documents each party uploads in the order they are sent, and the planted defects Sila must catch.

    node scripts/packs/ru-01-05.cjs <out dir>            (writes <out dir> and <out dir>.zip)
    PACK_DAY=2026-12-01 node scripts/packs/ru-01-05.cjs <out dir>

## What a pack is

A folder with `README.md` (the parties, then a section per shipment) and one folder per shipment holding:

- `00 Что выбрать.pdf`: the new shipment's answers (Новая поставка, от имени …), what Sila asks later, who uploads which
  file, and what Sila should catch;
- the documents, numbered in the order they are sent;
- each planted defect as `NN … (ОШИБКА - …).pdf` beside its `NN … (исправлено).pdf`, uploaded first and then corrected.

`kit.cjs` refuses a pack that misses any of it, and one with a document dated after the day it is printed: Sila takes
no document dated ahead of the day it is sent, so every date is counted from the print day (`PACK_DAY`, else today), and
only the arrivals lie ahead. Move a file's arrival to the day of the run to take it past arrival in one sitting.

## The packs

- `ru-01-05.cjs`: five imports into Russia by ООО «Балтика Фудс Трейдинг», cleared by ООО «Оазис Таможенный Брокер»
  (the live runs' parties, `web/tests/e2e-live/parties.cjs`): office desks by sea on open account, Wi-Fi routers by air
  paid in advance, towels by road under D/P, black pepper by sea under D/A, LED lamps by rail under a letter of credit. Each
  supplier, forwarder and bank works from its link. Everything in them is made up.
