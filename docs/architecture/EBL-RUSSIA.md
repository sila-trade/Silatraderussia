# The electronic bill of lading under Russian law, and where Sila stands (QA CF-06)

A study of what Russian law makes an electronic bill of lading, how the state system for electronic transport documents
(ГИС ЭПД) takes one in, and what Sila would need to carry one. Read 7 December 2026, from official texts only.

## What the law says

- **КТМ РФ, ст. 117** (as amended by Federal Law No. 294-ФЗ of 10.07.2023, in force from 01.09.2024; the library's
  `ru-ktm`, read from pravo.gov.ru):
  - п. 2: a contract of carriage by sea may be evidenced by a bill of lading "formed as an electronic document"
    (электронный коносамент);
  - п. 3: its formats and forms are set by the Federal Tax Service, agreed with the transport ministry; it is signed with
    an enhanced qualified electronic signature, or an enhanced unqualified one whose key certificate is made and used in
    the state services' infrastructure (ЕСИА) on the Government's terms;
  - п. 4: it is sent to the state system for electronic transport documents (ГИС ЭПД, the one Federal Law No. 259-ФЗ
    sets up), by the exchange the Government lays down.
  - Article 117 doesn't say an electronic bill must be named (straight): the card's caveat stands.
- **The tax service's order No. ЕД-7-26/382@ of 13.05.2024** (registered 31.05.2024 No. 78414, in force 01.09.2024;
  publication.pravo.gov.ru 0001202405310115): the format (XML) and the printed form of the electronic contract of
  carriage by sea and of the electronic bill. The bill is a set of exchange files, each signed by the party that makes it:
  the carrier's, the shipper's, the consignee's (`ContInfRecipient`), the carrier's on delivery (`ContInfDelivery`); each
  repeats the bill's unique identifier (`UID_BL`) that ГИС ЭПД gives it.
- **Government Decree No. 734 of 31.05.2024** (in force 01.09.2024 to 01.09.2030): the rules of exchange between the
  carrier and the shipper, and of sending the bill and what it states to ГИС ЭПД (its text isn't in Sila's library yet:
  to be read from its official publication before anything is built on it).
- **The transport ministry's regulation of ГИС ЭПД** (mintrans.gov.ru, version 1.8): the exchange runs between the
  information systems of electronic transport documents (ИС ЭПД) and ГИС ЭПД, by the rules of Decree 734 and its kin
  (No. 931 of 21.05.2022, No. 753 of 01.06.2024); it defines the electronic bill it takes as one "issued to a named
  consignee (именной коносамент)". That is the state system's present scope, narrower than Article 117.

## What follows for a shipment into Russia

1. Article 117's regime governs a contract of carriage by sea under Russian law. A bill a foreign line issues at a foreign
   port is usually under the law its contract names: its electronic form stands or falls by that law and by the platform
   it is issued on, not by ГИС ЭПД (the code's own conflict rules, in its chapter on applicable law, aren't in Sila's
   library yet: to be read before Sila says so on a file).
2. Under Russian law, an electronic bill is the one in the tax service's format, signed as п. 3 says, with its UID from
   ГИС ЭПД. A record kept in Sila (the carrier's eBL on Sila, DCSA-shaped, passed on by endorsement as Sila records it)
   is none of these, whatever its form.
3. Title by endorsement of an electronic order bill has no route in ГИС ЭПД today: it takes named bills only.

## Where Sila stands

- **eBLs issued in Sila are off, shown greyed with their reason** (`EBL=off`, the default; the owner, 24 December
  2026: the eBL is the most sensitive pathway, legally and in practice, and isn't chosen until Sila is connected to
  ГИС ЭПД with an enhanced signature and has its rulebook and permissions). The opening form, the file's details and the
  bill's page list it greyed, «Пока недоступно» and nothing more (`catalog.ts billUnavailable`; the reason stays
  here, never on a screen); every command refuses it. The mechanics stay built and walked (`EBL=on` in CI's live and scenario jobs): the carrier issues
  it, the holder endorses it and surrenders it for delivery, each step signed in Sila. Even switched on it is Sila's
  own record of the bill between the file's parties, not a Russian electronic bill (no tax-service format, no UID from
  ГИС ЭПД, no enhanced signature), and the file never says it is.
- **eBLs from other platforms** (DCSA PINT, `server/src/dcsa/pint.ts`) are set aside (`EBL_INTEROP = false`).
- Nothing in Sila signs with an enhanced electronic signature, holds a UID from ГИС ЭПД, or exchanges the tax service's
  XML.

## What carrying a Russian electronic bill would take

Sila doesn't issue the bill: the carrier does, in an ИС ЭПД that sends it to ГИС ЭПД (the decision and the record are
the carrier's and the state system's). Sila would carry it, as it carries every other body's decision:

1. **Take it in, by its UID.** The carrier (or its ИС ЭПД operator) gives the bill's UID; Sila reads the tax service's
   XML, checks each file's signature (enhanced, from an accredited certification centre) and shows the bill from it. The
   bill's own form is the printed form of order ЕД-7-26/382@, never a Sila layout.
2. **Record each step from ГИС ЭПД**, never as Sila's own: the consignee's acceptance, the carrier's delivery, each
   with its exchange file and its signature.
3. **Check it like any bill**: against the invoice, the packing list and the credit, as Sila checks a paper bill.
4. **Name the regime on the file**: a Russian electronic bill (its UID), a foreign platform's eBL (its platform, and
   that its effect under Russian law isn't established), or paper.

The first step needs an operator admitted to ГИС ЭПД (Sila as an ИС ЭПД operator, or a contract with one) and an
enhanced-signature check (an accredited certification centre's chain): both are owner decisions, recorded in
`docs/NEXT-STEPS.md`.
