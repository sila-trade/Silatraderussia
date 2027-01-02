# The real shipments' run, as the broker

The three real shipments and their document sets, run by hand on the local stand, one window after another, from the
broker's seat. Their names, numbers and figures stay on the stand: this note names none.

## What was run

| Shipment | What it is | How far it went |
|---|---|---|
| 1 | A groupage truck under a TIR carnet: four files on one truck, one per invoice (one invoice per supplier, c64) | Every file opened and its documents sent, checked and signed as far as the set allows |
| 2 | Goods delivered to a company in another member state | Not run: Sila opens files only for an import into Russia (the owner's rule; customs transit RL-04 is parked) |
| 3 | A truck import, one invoice | Run through to the declaration sheet |

The documents the sets don't hold (the transit declaration, the freight invoice, the foreign trade contract) stay open on
their rows, as they should.

## Fixed at the root

- **The supplier's e-mail is optional at opening** (the owner's word): with none, Sila sends the supplier nothing, and
  the opener adds its documents for it, marked «получен вне Sila, добавлен за отправителя». Nothing waits on the
  supplier's proforma or payment. Under a letter of credit the e-mail stays required (c49).
- **A plate is one plate however it is typed**: Cyrillic and Latin letters that print alike are the same, and a field
  holding the tractor's and the trailer's plate holds two. The same truck's papers, sent on one file, are offered on
  the other files on that truck, including those the broker runs alone for its client.
- **The post a consignment note names** is the post the place check and the redirect read. The reader takes it, marked
  unsure, from the sender's instructions. After arrival, a file can be brought only to the post the consignment note
  names.
- **A lead says «свой документ»** only when the row is the actor's own.
- **A file opened after the goods left asks for no proforma** on open account or by collection.

Each fix has its one test, and the walks pass on it.

## Reader misses (listed only, no fixes)

No wrong value was read as sure. The misses:

- Invoices:
  - the number, total, buyer, IBAN and Incoterm often empty;
  - the bank's name cut short;
  - pieces read into «Места»;
  - quantities empty;
  - prices and codes misread;
  - one line split into two;
  - the totals row read as a line.
- Packing lists:
  - almost empty on one set (8 positions of 27, no number, no totals), although the text layer holds them;
  - a merged places cell;
  - the gross weight of another set.
- Consignment notes:
  - all fields unsure;
  - the plates empty;
  - the loading place misread;
  - the consignee read as another party (its name printed in Latin letters);
  - the places and the carrier.

## For the owner

- **The delivery country on a consignment note.** A client can be recorded by name alone (c30), and nothing flags a
  note delivering outside Russia on an import file. Closing that needs a delivery-country field on the note, which is a
  screen change.
- **Shipped before opening.** The opening form has no departure date or "already shipped" choice, so a file opened
  after shipping learns it from the dates alone.
- **The arrival post list** mixes road crossings (МАПП) and inland posts in one list.
- **A household row for industrial goods.** ТР ТС 004/2011's certification rows are named for household appliances.
  An industrial controller under the same code is asked for the household certificate, and the declarant answers it.
  A rule that asks instead broke the declaration for ordinary LED lighting, so it was taken back.
- **Still open from earlier:**
  - the certificate of origin's reason on one file;
  - whom «Запросить документ» can ask;
  - the «До отгрузки» labels;
  - the tariff short name for chapter 38.
