# 0019 · A file is built from Sila's reference data, and Sila keeps it moving by itself

**Context.** A new file took the goods as a few typed words and a "kind of goods" the importer chose; the HS codes were
optional. The approvals and documents a file needs followed from that choice, so a wrong button made a wrong file,
and the server took the kind of goods from the browser. Where the goods leave from was typed too. And nothing in Sila
moved with time: an overdue document was visible to whoever opened the file, but nobody was told, and people who
work in Sila heard of nothing unless they were signed in. A working platform decides from its own data, the same way
every time, and keeps files moving without anyone at Sila stepping in.

**Decision.**
- **The goods are their lines in the ТН ВЭД ЕАЭС tariff.** The importer (or its broker) finds them by name or code in the
  tariff and picks the 12-digit lines (`components/sila/tariff-codes.tsx` GoodsPicker); each shows its duty and the
  authorities that release it, and a line the EAEU or Russia bans can't be picked. The rules core takes the codes and decides
  the rest on the server, whatever a caller sends: the goods' name in both languages from the tariff's own words
  (`goodsName`), their kind (`goodsOf`), the approvals and documents (`retariff`). A file isn't opened without goods
  from the tariff (`goods_from_tariff`) nor for prohibited ones (`prohibited`). Correcting the goods is picking other
  lines, until the supplier's invoice lists them; from then on the invoice's lines are the goods and the broker
  confirms their codes. There is no manual "kind of goods" any more.
- **Where the goods leave from is a place of UN/LOCODE's.** The UN's code list of trade locations, one file per country
  (`web/public/data/locode`, `npm run ref:locations`), loaded when the country is picked; the places serving the mode
  come first. The file keeps the place's five-character code; the server reads the name from the list itself and
  refuses a code it doesn't hold (`place_from_list`) or one in another country (`place_country`).
- **So are the ports on transport documents.** A bill of lading, air waybill or CMR states where the goods were
  loaded as a UN/LOCODE place (the file's to start, any country picked) and where they were discharged as one of
  Sila's posts; the document keeps the codes, named as the list names them. The B/L editor does the same, and an eBL
  sent over DCSA carries the port of loading as its `UNLocationCode`. The browser runs each act first with only the
  countries it has loaded, so there a country it hasn't loaded is the server's to judge.
- **An invoice's incoterm is one of Incoterms 2020's eleven rules**, picked, with its place as the document writes it
  (`incoterm_rule` otherwise).
- **An agency's measure names a heading or subheading of the tariff** (4 or 6 digits that some line falls under,
  `hs_not_in_tariff` otherwise), shown with the tariff's name for it as the officer types.
- **Sila's daily round.** From 07:00 Moscow time, once a day (each step's command key carries the date, so a restart
  doesn't repeat it and a server asleep through the morning runs it on waking), the server runs two system commands:
  `remindDue`, which tells whoever owes a document overdue or due within two days (a supplier, forwarder or agent by
  e-mail with its link, which lists them; anyone else in their workspace), once a day per document and recorded on the
  file; and `sendDigests`, one e-mail a day to each person working in Sila with what is new and unread for them (for
  customs officers who ask, their post's arrivals), never a document, which anyone can turn off.

**Costs.** The tariff and UN/LOCODE must be kept current (`ref:tariff`, `ref:locations`); a place UN/LOCODE lacks
can't be named until it is added there. Every API caller must send tariff codes and a UN/LOCODE. E-mail reaches
members now: the outbox and its provider carry more.
