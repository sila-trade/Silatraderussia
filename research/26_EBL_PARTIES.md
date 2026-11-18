# 26 · The eBL's parties: who they are in law, the papers they give, and how title moves between them

Written 12 October 2026. Decision: `docs/adr/0026-ebl-parties.md`. Code: `web/src/lib/sila/parties.ts` (roles, papers,
identifiers, the title path), `actions.ts` (`transferEbl`, `nameSellerBank`, papers), `components/sila/title-pass.tsx`,
`titles.tsx` (a carrier's or bank's desk). Tests: `server/test/ebl-title.test.ts`, `law-corpus.test.ts`.

## 1. The law an eBL on Sila rests on

- **The bill of lading is the Maritime Commercial Law's** (Decree-Law 28/1980). It evidences the contract of carriage
  and is signed by the carrier or for it (Art. 176). The original handed to the shipper gives its lawful holder the
  right to the goods (Art. 177). It is issued to a named person, to order or to bearer, and passes by endorsement or by
  delivery; it may forbid its own transfer (Art. 178). The carrier delivers to its lawful holder (Art. 185), and a
  delivery order passes as the bill does (Art. 184).
- **The ship agent** is the carrier's agent where it has no branch: it receives the goods and delivers them to those
  entitled (Art. 136), and represents the carrier in suits there (Art. 138). Only a Kuwaiti in the Ministry of
  Communications' register of ship agents may act as one (Art. 139).
- **Electronic records** have the effect of paper (Law 20/2014, Art. 3), but the law leaves out negotiable instruments
  and documents a special law regulates (Art. 2(c), (d)), and Kuwait hasn't adopted UNCITRAL's MLETR. So an eBL on Sila
  binds its parties because each agreed to deal electronically (Art. 4–5) under Sila's eBL terms, accepted by every
  issuer and holder. A record has effect only if it shows who made it and who received it, and when (Art. 9(c)); it is
  the originator's when its own people or someone it authorised made it (Art. 11); a protected signature identifies
  its signer, who alone controls it (Art. 19).
- **Banks** act under the ICC rules their credit or collection incorporates. Under a credit (UCP 600): the nominated
  bank and the issuing bank examine the documents (Art. 6, 7, 12, 14, 15) and a bank that refuses them says so and
  holds them or returns them to the presenter (Art. 16). Under a collection (URC 522): the remitting bank sends the
  documents and the collecting bank presents them to the drawee (Art. 3, 5), releasing them on payment or acceptance
  (Art. 7); goods are not consigned to a bank without its consent (Art. 10). Kuwait licenses no shell bank and its
  banks deal with none (Law 106/2013, Art. 8).

## 2. The parties

| Party | In law | With the bill | Papers it gives Sila |
|---|---|---|---|
| Supplier (shipper) | Shipper (Art. 176–178) | Receives the original and holds title until it endorses it | Kuwaiti: CR, authenticated signatory, KCCI. Foreign: registry extract, then signatory and bank account on its supplier checklist |
| Freight forwarder | Carrier when it issues its own bill (Art. 176) | Books carriage; as an NVOCC it issues | As a supplier; as an NVOCC, as a carrier |
| Shipping line / NVOCC | Carrier (Art. 176, 177, 185) | Issues and signs the eBL; delivers to its lawful holder | Who it is and who signs for it, its terms of carriage (Art. 176, 196) with its SMDG code or SCAC |
| Ship agent in Kuwait | Carrier's agent (Art. 136, 138, 139) | Takes the surrendered eBL, issues the delivery order | CR, signatory, KCCI, its entry in the ship agents' register (Art. 139), the carrier's appointment (Art. 136, 138) |
| Bank | Nominated, issuing, remitting or collecting bank; consignee where the goods are consigned to it | Holds the eBL while it examines or presents the documents; passes it on or returns it under its own reference | Its banking licence with its BIC (and LEI), and the list of who signs for it (Law 106/2013, Art. 8; Law 32/1968) |
| Importer | Consignee or last endorsee (Art. 178, 185) | Takes title last and surrenders the eBL for delivery | CR, import licence (Law 43/1964, Art. 1–2), signatory, KCCI |
| Customs broker | Files for the importer | Holds no title | CR, broker licence, signatory, KCCI |

Every paper says, where Sila asks for it, the article it is asked under. A paper's identifiers are checked in the form
their standard sets (BIC: ISO 9362; LEI: ISO 17442 with its check digits; a carrier code: 2 to 4 letters); the
registers that issue them are for Sila's checks (an LEI at GLEIF, through due diligence) and its reviewer.

**How each joins.** No public sign-up for these roles: a supplier, forwarder, line, agent or bank comes in through the
request link a party on a file sends it, claims the account, and gives its papers; Sila's reviewer decides. Its
verification lists the papers its role gives; once all are given, the application is ready for review. Until it is
verified, an eBL can't pass to or from it (`eblReady`).

**The bill's form, and when a party must register (the owner's decisions, 12 October).** By sea the transport
document is what the buyer and seller agreed in their contract (a credit names the one it takes: UCP 600 Art. 20 for a
bill of lading, Art. 21 for a sea waybill, eUCP for an electronic one). The shipper asks its carrier for it in its
shipping instructions, and the carrier issues it. Sila records it on the file: the importer chooses it when it opens a
sea shipment, with no default (an eBL issued in Sila, a paper bill of lading, or a sea waybill), and can change it until
the bill is in. The issuer issues the form the file asks for (`issueBl` refuses another), the supplier's link shows it,
and only a paper bill has originals to track.

Parties join during the shipment, from the link Sila sends each. On its link a party uploads what it is asked for, or
opens an account if it chooses. Only an eBL makes registering necessary: every party it passes through registers from
its link before it does anything on the file, since an eBL holds only between companies with their own accounts and
people (Law 20/2014, Art. 9, 11). It can still write to the buyer meanwhile (`mustRegister`, enforced on the server).

| On the file | Must register from its link |
|---|---|
| By sea, eBL agreed, on open account or paid in advance | The supplier (shipper, when to its order), whoever issues the bill (the line, or the forwarder for its own house bill), the ship agent it is surrendered to |
| By sea, eBL agreed, under a letter of credit or a collection | As above, and the bank the credit nominates or the remitting bank, and the issuing or collecting bank |
| By sea, paper bill of lading or sea waybill agreed | Nobody; each works from its link, or registers if it chooses |
| By sea, no form recorded (files opened before the choice) | Nobody; the issuer chooses the form, suggested by the payment |
| By air (air waybill) or road (CMR) | Nobody: neither is a document of title |
| A bill already in that isn't an eBL (paper, a sea waybill, one issued elsewhere) | Nobody from then on |

The importer and its broker are registered already. A forwarder that only books, with the line issuing the bill, is not
on the eBL's way and works from its link. Registering is the account (the company's contact sets the password from the
e-mail Sila sends it); verification follows as above and decides when an eBL can reach it.

## 3. How title moves

The path follows the bill's form and the payment on the file (`titleNext`):

- **Straight bill** (to a named consignee, or marked not negotiable, Art. 178(4)): no endorsement; the consignee
  surrenders it.
- **Letter of credit:** shipper → the bank the credit nominates (named by the seller on the file) → the issuing bank
  (the buyer's) → the applicant, once the issuing bank releases the documents.
- **Collection:** shipper → the remitting bank (named by the seller) → the collecting bank → the drawee, on payment or
  acceptance.
- **Open account:** shipper → buyer.
- **A bill to a bank's order** (the goods consigned to it): that bank is on the path before the buyer, and only it
  passes the bill to the buyer, which releases the goods on its reference.

The next party on the path is the expected step; the holder may pass to a later one (its title, its risk), never the
buyer ahead of a bank the goods are consigned to. A bank's step carries its own reference: honouring, releasing or
refusing is its decision, in its own system; Sila records it. A bank that refuses returns the bill to whoever
endorsed it to it, saying why (UCP 600, Art. 16); the presenter can present again or return it in turn. Every step is
signed (an act on title), kept in the file's history, recorded on chain where one is connected (a return moves
possession as an endorsement does), and carried over DCSA's PINT when the bill leaves Sila.

Rules the hosted run of 12 October tightened:

- **The bill states its port of loading** before it goes to the shipper or is issued (Maritime Commercial Law,
  Art. 176(3), lists the port of departure among the particulars a bill must state).
- **One act releases the goods under a credit.** With an eBL on the file, the bank releases the documents and the goods
  by endorsing the bill to the applicant, under its one reference; Sila records the presented set as released with it
  and offers no separate "release" while the eBL is active (Art. 178: an order bill passes by endorsement).
- **The credit goes on only when the importer sends it** (owner's decision, 12 October, reversing that night's
  rule): it reaches the importer first, like every document, and the importer's Send offers it to the beneficiary
  and the bank the credit nominates (UCP 600, Art. 9, 12). No document given to one party reaches another without the
  consent of whoever it was given to.
- **A missing credit number on the invoice is no discrepancy**; a different one is (UCP 600, Art. 14(d)).
- **An eBL is suggested under a credit or a collection** once every bank named on the file is verified on Sila; paper
  otherwise.
- **The broker is held up only by what it declares from**: the letter of credit and the banks' papers never block the
  declaration (the same rule that decides what the importer sends it).
- **E-mail:** each endorsement e-mails only the new holder (it has to act); the others on the file see it in Sila.

The collection run on hosted the same night (SF-26-01025, cash against documents) added:

- **A collection is not a credit.** Under a collection the banks don't examine or refuse documents: the collecting
  bank presents them to the buyer (URC 522, Art. 5), endorses the bill to it once paid, and a bill goes back when the
  collection is unpaid or unaccepted (Art. 26), never "refused" under UCP 600, Art. 16. The bank consignee is named
  as the collecting bank, not the credit's bank.
- **The buyer pays before it passes documents on.** Once its bank presents the documents for payment, paying (the
  amount the invoice states) leads the importer's file; the bank then endorses the eBL to it.
- **The bill comes before the set.** The seller is asked to present to the bank only once the bill of lading is
  issued; until then its page says the line issues it and the draft comes back to check.
- **No agent named:** the importer holding the eBL is asked to name the shipping agent at the port, then surrenders
  the eBL to it for the delivery order.

The owner's decisions of 12 October added:

- **A collection's bill goes to the shipper's own order by default**, endorsed through the remitting and the collecting
  bank to the drawee once paid. A bank is consignee only with its agreement (URC 522, Art. 10(a)), so the bank's order
  stays a choice the issuer makes on the parties' instruction, with that article beside it; a credit's bill stays to the
  issuing bank's order unless the credit calls for the shipper's. Customs' consignee check accepts a shipper-order bill
  under a credit or a collection (the banks' path ends with the importer), and otherwise once the importer holds it. A
  sea waybill names the buyer, never the shipper's order. A bank on its link that holds the eBL keeps its link while it
  does, to pass it on.
- **A party that won't use its link isn't a dead end.** The importer or its broker may add a document the supplier,
  line, forwarder or agent sent outside Sila. It is recorded as that party's document, added and signed by the uploader,
  not signed by its issuer; the issuer check says so, and the party sees it on its link if it opens it later. The eBL
  and the broker's appointment are never added this way. With no shipping agent named, the eBL is surrendered to the
  line that issued it.
- **A link signer is one of the company's signatories.** A company that works from links names, on its authority to
  sign (or, in Kuwait, its signature authentication), who signs for it; a supplier's signatory comes from its checklist.
  On its link the signer picks a name from that list (Law 20/2014, Art. 11, 19), and the server refuses any other. With
  no names on file the signer types its name, as before.

## 4. Screens

- **The holder** passes title from the file (supplier, importer) or its link (a party without a workspace): the
  expected step first, each with its reason and articles, then the reference and, for a return, the discrepancies,
  then the signature.
- **The seller** names its bank on a file paid through the banks (only a bank verified on Sila, not the buyer's).
- **A carrier, ship agent or bank seat** opens on its bills of lading: the eBLs it holds now, each passed on from
  there; for a bank, the files it is named on whose eBL hasn't reached it; and, one line each, the bills it issued or
  passed on, with who holds them now. Its company papers page lists what its role gives and why.

## 5. Open

- **Beneficial owners.** AML Law Art. 5 binds banks and the businesses it names, not Sila; MOCI Resolution 4/2023
  (Art. 3, 5, 8) has every Kuwaiti company keep a register of its beneficial owners (25%). Asking every party for it
  (importers and brokers too) is the owner's call; Sila's due diligence reads ownership from the LEI register meanwhile.
- **MLETR.** Should Kuwait adopt it, an eBL would rest on the law rather than on the parties' agreement; the record
  Sila keeps already meets its reliability test (Art. 10–12: one record, its holder identified, its integrity kept).
- **Bank examination** of the documents stays in the bank's own system and the bank space it is given on the file;
  Sila carries the set and records the bank's word with its reference. The nominated bank holds and passes the eBL with
  its reference but records no examination of its own (UCP 600, Art. 12, 15(c)). Kept so until a nominated bank asks
  for it (owner's decision, 12 October).
- **Place of issue and the vessel's flag** are particulars Art. 176(3) also lists; the bill form doesn't ask for them yet.
