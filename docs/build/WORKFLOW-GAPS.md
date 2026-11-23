# Workflow gaps, 27 October 2026

A broker pointed out that shipping lines sometimes appoint the broker. That is right, and Sila didn't allow it: only
the importer could choose one. This note checks the import's steps (`TRADE-FLOWS.md`, S1–S21) against the code, party
by party, for the same kind of gap: a step practice gives to someone Sila doesn't let take it.

## 1. Who arranges the customs clearance

**Practice.** The importer is always the principal: the broker clears on the goods owner's authorisation (GCC Common
Customs Law Arts. 110–111, the delivery order endorsed to the broker, and the consignee's letter to customs naming the
agent). But who chooses the broker varies:

- **The importer**, with its own broker. This is the usual case for regular importers.
- **The importer's forwarder in Kuwait**, which collects the delivery order, clears through its own licensed staff or
  a partner broker, and delivers. It does this under any delivery terms, including CFR and CIF, where the supplier
  books the sea freight.
- **The shipping line or its Kuwait agent**, selling door delivery. Maersk, for example, books dry cargo to Kuwait as
  store-door delivery.
- **The supplier**, under DAP or DDP, through its forwarder's agent in Kuwait.
- **A consolidator**, on cargo in a shared container.

**Sila today.**
- Only the importer appoints a broker (`appointBroker`), or accepts one that invited it.
- A broker can't be named by anyone else on the file.
- The importer can name a forwarder only under E and F terms, and only as the one who books the main transport. A
  Kuwaiti forwarder handling clearance and delivery under CFR or CIF has no place on the file.

**The change (built 27 October, on the work branch for the next release).**
- **Opening the file:** the broker step asks *who arranges the customs clearance*:
  - **we appoint our broker**: as now;
  - **our forwarder**, named here from the list or by e-mail, whatever the delivery terms;
  - **the shipping line or its agent**, named the same way;
  - **the supplier**, under D terms;
  - **later**: as now.
- **Naming the broker:** the arranging party names the brokerage from its link or its account. It picks one on Sila,
  or gives an e-mail, and Sila invites that brokerage.
- **Signing:** the importer gets one request: sign the appointment of the brokerage that party named. It is filled
  in, and stays the importer's signature as the law requires. The broker then accepts the shipment, as now.
- **Overriding:** until a broker is named, the importer can still appoint one itself from the file.
- **In the file:** the arranging party is on it, sees its header and the step it owes, and nothing else unless the
  importer sends it documents.

**Accounts.** No new kind of account:
- **The arranging party** works from its request link, as suppliers and forwarders already do, or from its account if
  it has one.
- **The broker** must have a brokerage account, as now: it prepares the declaration.
- **The importer** keeps its account and signs.
- **A forwarder or line with its own brokerage licence** registers the brokerage as its own company on Sila. One
  person can hold a seat in both.

**What it touches:**
- **The file:**
  - who arranges the clearance, and the brokerage it named (`types.ts`);
  - who sees the file and who the server indexes it for (`engine.ts` `fileParties`).
- **The rules:**
  - opening a file with an arranging party (`createShipment`);
  - the new act naming the broker (`nameBroker`, `nameBrokerByEmail`), with its policy check, the server's command
    spec and its slice;
  - the importer's next step: waiting for the broker to be named, then signing (`procedure.ts`, `next-step.tsx`).
- **The screens:**
  - the opening form's broker step (`new-shipment.tsx`);
  - the arranging party's card on its link and its file (`party-screen.tsx`);
  - the importer's file;
  - the broker's request, which names who chose it.
- **The messages:** the new notices and e-mails, with their catalogue entries (`MESSAGES.md`).
- **The checks:**
  - a rules test (`server/test/clearance.test.ts`);
  - the walks, with "who arranges the clearance" as three more ways of the broker dimension (`journeys.test.ts`);
  - a live journey with a forwarder new to Sila naming the broker (`web/tests/e2e-live/clearance.cjs`, in CI's live
    job);
  - the message catalogue, with the five new messages (`MESSAGES.md`).

### 1.1 The bank's shipping guarantee (built 27 October)

- **Recording it:** once the goods are in and the original bills of lading are still with the importer's bank, the
  importer's step offers *record a shipping guarantee*: the bank's reference and the day, signed. The guarantee is the
  bank's; Sila keeps it as the importer states it, like the release by a bank not on Sila. It serves too where the bill
  is made out to the bank's order, as a credit's often is: it stands in for the bank's release of the goods.
- **The delivery order:** it no longer waits for an original. The shipping agent is told to issue it against the
  guarantee, and whoever collects it (the broker, else the importer) is told to hand the guarantee in. The broker isn't
  told which bank.
- **The declaration:** the broker approves it from the copies on the file. Customs takes them against the importer's
  undertaking to produce the originals (GCC Common Customs Law Art. 27(1), the invoice within 90 days; Art. 48, the
  other documents). That is customs' to accept: Sila shows it as a note, not a hold.
- **Afterwards:** once the bank releases the originals (paid, accepted or settled, or the release recorded), the
  importer's step is to hand one to the agent. The importer records it (or the agent, that it took it); the agent
  returns the guarantee to the bank, which is told if it is on Sila.
- **Checks:** a rules test (`server/test/guarantee.test.ts`); a walk turn under a credit and both collections
  (`shipping-guarantee`); the trade's order (`workflow/flows.ts`: the delivery order and the approval follow the bank's
  release, or the guarantee); two new messages in the catalogue.

### 1.2 The industrial exemption (built 27 October)

**Practice, as found.** Two levels:
- **The plant's certificate.** PAI studies a licensed plant's inputs once (raw materials, packaging, spare parts, by tariff
  code, against the licensed annual capacity and last year's accounts) and issues its industrial exemption certificate
  (e.gov.kw, PAI's exemption study; GCC Unified Industrial Regulation, Kuwait Law 22/2009 Art. 17(1)). The GCC controls
  give the approval annual quantities and keep it while the plant operates.
- **Each shipment.** Each import is an industrial exemption transaction drawn on it: the plant applies on PAI's portal,
  pays the fee (PAI's "customs exemption payment (B9)" service), and PAI sends it to the customs system, where customs
  applies it on the declaration (customs and PAI, August 2026, on paying these transactions online to speed them to
  the customs system). Goods used otherwise owe the duty (Law 56/1996 Art. 42).

**Sila.**
- **The account:** the importer gives PAI's certificate on its company page: number, date, and the tariff codes or
  headings it lists. Only its own people see it.
- **The file:** where the certificate covers some of the goods lines, the file's declaration step says so and offers to
  record PAI's exemption for the shipment, with PAI's reference. The broker is told, and claims it on the declaration.
- **The estimate and the sheet:** Sila's duty estimate charges nothing on the lines it covers; the declaration sheet
  lists it, under the certificate.
- **Checks:** a rules test (`server/test/industry.test.ts`), a walk turn (`industry-exemption`), one new message in the
  catalogue.
- **Not built:** the annual quantities and what each shipment draws from them. PAI keeps that count; Sila would only
  copy it.

## 2. Other gaps

| # | Gap | Practice | Sila today | Proposal | Needs |
|---|---|---|---|---|---|
| 2 | **A broker's clients who aren't on Sila** | Brokers are Sila's way in (free for them), and most of their clients won't register at first | A broker opens a file only for a client that has registered, been verified and signed its appointment | Kept as it is (owner, 27 October): the client engages the supplier, pays for the goods and authorises the broker, so it stays the one on the file. If brokers ask, the most to add is a broker inviting a client by e-mail, which still names its supplier and signs from a link | Decided |
| 3 | **Files a forwarder runs for its client** | Small importers leave everything to their forwarder | Only the importer or its broker opens a file | As 2: the importer stays on the file. Its forwarder already arranges the clearance from its link (§1) | Decided |
| 4 | **Duty exemptions** | PAI exempts licensed manufacturers' raw materials, packaging, spare parts and machinery from duty: a certificate for the plant, and an exemption for each shipment drawn on it, which PAI sends to the customs system | Built 27 October (§1.2 below) | | A broker to confirm the per-shipment step and its name (question 6) |
| 5 | **The importer declaring itself** | The law accepts the declaration from the goods owner or its authorised representative (Art. 110). Large importers have their own clearance staff | Sila keeps the licensed broker as the declarant: a product choice (`TRADE-FLOWS.md` §10.3) | Keep. Revisit when a large importer asks | Your decision, later |
| 6 | **Express couriers** | DHL, Aramex and others clear parcels under their own licence for the consignee | Not covered | Out of the MVP: small parcels, the courier is the declarant | None now |
| 7 | **Customs regimes other than home use** | Temporary admission (exhibitions, project equipment), transit to Iraq, free zones, re-export | Only import for home use | Out of the MVP. Transit to Iraq is the large one, for later | None now |
| 8 | **Delivery before the original bill arrives** | Under a credit or a collection the goods can arrive before the originals. The importer's bank gives the line a shipping guarantee, and the line issues the delivery order against it; once the bank releases the originals, one goes to the line, which returns the guarantee to the bank | Built 27 October (§1.1 below) | | A broker to confirm the lines' practice (`TRADE-FLOWS.md` §10.11) |

## 3. Checked and covered

These were checked against the code on the same pass:
- **Forms of the transport document:** a paper bill to order, a straight bill, a sea waybill, a telex release, an eBL,
  an air waybill and a road consignment note.
- **The banks:** collections (D/P, D/A) and credits.
- **Consolidation:** house bills and house air waybills, issued by the forwarder.
- **Who sends what:**
  - the supplier names its forwarder or its line from its link;
  - a line or agent not on Sila has the importer or the broker upload what it issued.
- **The broker's side:**
  - a broker that declines a shipment, and the importer choosing another;
  - a file moved to another broker;
  - the clerk preparing the declaration and the licensed broker approving it.
- **Invoices and lots:**
  - several invoices on one transport document;
  - one invoice shipped in parts across files.
- **Origin and the land borders:**
  - GCC and Arab origin;
  - the land borders, duty-paid at the first point of entry or in transit;
  - a trader re-exporting, with the origin apart from the supplier's country.
- **Insurance:** the importer insures in Kuwait under F and C terms.
- **Delivery and timing:** the delivery order once the line's charges are paid; free time and deadlines.

## 4. Questions for a broker

1. When a shipping line or a forwarder appoints you, who signs your authorisation at customs: the importer, or the
   line?
2. Does the line endorse the delivery order to you directly?
3. On which bookings does it happen: door delivery, shared containers, DDP, all of them?
4. Who pays you: the line or the importer?
5. Do lines and forwarders in Kuwait often hold their own brokerage licence?
6. Is PAI's industrial exemption certificate issued for each shipment?
7. Do the lines issue a delivery order against a bank's shipping guarantee, and on what form?

## 5. Every configuration practice uses, against Sila (27 October, evening)

The owner asked whether every shipment configuration of traditional practice is accounted for. Each dimension an
import varies on, with what practice uses and what Sila does, checked in the code. **Walked**: in the rules and in the
walks (`server/test/journeys.test.ts`). **Partly**: works, with something practice does missing. **Missing**: not on
Sila. **Out of the MVP**: decided.

### 5.1 Covered

| Dimension | What is walked |
|---|---|
| Payment | Advance (whole, or a deposit), open account, collection D/P and D/A, letter of credit (sight; usance as the bank's own terms); refusals, waivers, amendments, cancellation, unpaid and protested drafts; banks on Sila, on a link, or recorded by the importer |
| Delivery terms | All eleven Incoterms 2020 rules, with who books the carriage under each |
| Mode | Sea (FCL and LCL under house bills), air (master and house air waybills), road through the land borders (duty paid at the first GCC point of entry, or in transit) |
| Transport document | Paper bill to order, to a bank's order or straight; sea waybill; telex release; eBL in Sila and between platforms (DCSA); air waybill; road consignment note |
| Parties | Supplier or its forwarder or line books; a trader selling goods of another origin; a supplier in a free zone; agent on Sila, on a link or not on Sila; broker appointed, invited, changed, declining |
| Who clears | The importer's broker, or one named by its forwarder, the line's agent or the supplier (D terms) |
| Documents | Several invoices on one transport document; one invoice shipped in parts across files; corrections; documents added beyond the checklist |
| Goods | Every body's requirements by tariff line (food, meat, plants, medicines, cosmetics, conformity products, telecoms, chemicals, vehicles), bans and measures |
| Duty | GCC and Arab (GAFTA) origin, duty paid at the first GCC entry, PAI's industrial exemption |
| Contingencies | Goods before the originals (the bank's shipping guarantee), arrival moved, cancelled files, a party removed or suspended |

### 5.2 Missing or partly covered

| # | Configuration | Practice | Sila today | Weight |
|---|---|---|---|---|
| 9 | **One shipment, several suppliers** | A small importer buys from several factories; its forwarder consolidates them into one container under one bill | One supplier per file: a second invoice is always the same supplier's | High: common for SME importers buying from China |
| 10 | **Deposit, then the balance against copies** | "30% advance, 70% against a copy of the bill of lading": the supplier releases the originals or telexes the bill once the balance arrives | The deposit is paid and confirmed; the balance and the supplier holding the bill until it is paid aren't steps | High: the usual term with Chinese suppliers |
| 11 | **One credit over several shipments** | A credit allowing partial shipments, drawn file by file | Each file checks its invoice against the whole credit; nothing tracks what has been drawn | Medium |
| 12 | **Originals late outside the banks** | Open account or advance, originals delayed or lost in the courier: the importer's bank issues a shipping guarantee or countersigns the line's indemnity | The guarantee is offered only while the bank holds the originals; the importer can't record courier originals received | Medium |
| 13 | **Bulk and break-bulk** | Grain, steel, cement on chartered vessels, under charter-party bills (UCP 600 Art. 22) | The library has the charter-party bill and the charter party, but a file's transport document is a liner bill, a waybill or an eBL only | Medium: few importers, large shipments |
| 14 | **One multimodal document** | Sea to Jebel Ali or Dammam, then road, under one combined transport bill (UCP 600 Art. 19) | Handled as a road file with the GCC port's declaration; the combined document isn't the file's transport document | Low to medium |
| 15 | **Other exemptions** | KDIPA's licensed investments, government bodies, charities, diplomats, goods returned to Kuwait | PAI's industrial exemption only (the same mechanism would carry the others) | Medium (KDIPA), low (the rest) |
| 16 | **Goods of no commercial value** | Free replacement parts, samples: a proforma "for customs purposes only" | Every file prices its goods from the invoice | Low |
| 17 | **The supplier's forwarder sending its documents** | The supplier hands its whole document request to its forwarder at origin | The supplier names its forwarder for the transport document only | Medium (owner agreed in principle) |

### 5.2a How CargoX handles each, and what Sila builds

CargoX is a document-transfer and eBL platform with government filings (`research/01_CARGOX_FUNCTIONAL_SPEC.md`). It
carries documents between companies, issues and transfers eBLs, and files for customs (Egypt ACI, Abu Dhabi, the UAE's
MPCI). It doesn't model the commercial shipment: who pays what when, credits drawn, suppliers on a file. The owner
decided all nine are built (27 October), checked first against CargoX, and none ships before the owner has gone
through them.

| # | CargoX | Sila builds |
|---|---|---|
| 9 | Egypt ACI: each foreign exporter uploads its own document set (an "ACI envelope") under the shipment's ACID; several bills under one shipment take a master ACID with house ACIDs ([AHK FAQ](https://aegypten.ahk.de/en/services/aci-cargox-informations/frequently-asked-questions-concerning-the-advanced-cargo-information-system-decision-n.-38-2021)). MPCI: forwarders file house bills under the master | Another supplier on the file, named by the importer or its broker: its own invoice, packing list and certificate of origin, from its own link; on files paid in advance or on open account (through the banks, each seller presents under its own credit or collection) |
| 10 | No payments in CargoX; with an eBL the seller holds title and transfers it once paid | The balance as a step: after the transport document, the importer pays the balance against its copy; the seller confirms it, and only then sends the originals, has the bill released by telex, or transfers the eBL |
| 11 | Credits through Contour, eUCP; drawings are the banks' | A shipment drawn under a credit already on another file: the credit's amount drawn so far, file by file, and its remaining balance in the checks |
| 12 | The letter of indemnity is a document type it carries; the eBL removes the need | The bank's shipping guarantee (or its countersigned indemnity) also where the originals come by courier and haven't arrived; the importer records the originals received |
| 13 | Structured eBL on the BIMCO CONGENBILL template (charter-party bill) | Bulk on a chartered vessel as a choice when the file opens: the charter-party bill as the file's transport document (UCP 600 Art. 22), no containers |
| 14 | FIATA eFBL, issued by forwarders with their FIATA ID | Sea to a GCC port then road, under one multimodal bill (FIATA FBL, UCP 600 Art. 19), as the file's transport document |
| 15 | No exemption logic; exemption papers travel as documents | The industrial exemption generalised: KDIPA's licensed investments, government and military imports (GCC CCL Art. 102), charities (Art. 104), diplomats (Arts. 99–101), goods returned (Art. 105), each with its body's reference; the estimate leaves out what it covers |
| 16 | Nothing particular | Goods of no commercial value (samples, free replacements) as a choice when the file opens: a proforma "for customs purposes only", no payment, the duty estimated on its value |
| 17 | Delegations: an exporter invites a verified representative (a forwarder) to file for it, chooses who pays; no sub-delegation; an active window | The supplier hands its document request to its forwarder from its link; the forwarder sends them for the supplier; the supplier can take it back |

### 5.2b Built (on the work branch, not released)

Row 9 (several suppliers on one shipment) is set aside for now (the owner, 27 October).

- **Row 10, deposit then balance.** The proforma states the deposit; once the seller confirms it, the balance is a step
  after the transport document: the importer pays it against the bill's copy and uploads the transfer confirmation,
  checked against the seller's account. By sea the seller keeps the title (originals, telex release or eBL) until it
  confirms the balance, and the delivery order waits. Tests: `server/test/balance.test.ts`; live: `balance.cjs`.
- **Row 11, one credit over several shipments.** The credit states whether it allows partial shipments (field 43P;
  unstated, it does: UCP 600 Art. 31 a). Opening a file under a credit, the importer can choose one already issued on
  another of its files to the same supplier, if it allows partial shipments and hasn't expired: the file takes the
  importer's copy of it, has no proforma of its own, and the supplier is asked at once for its documents. The checks on
  each file show what the others drew on the credit and what it has left, within its tolerance (Art. 30 a), and flag a
  second drawing on a credit that doesn't allow partial shipments. Tests: `server/test/credit-draws.test.ts`; walks:
  `drawn-under-credit`; live: `credit-draws.cjs`.
- **Row 12, originals late outside the banks.** Paid in advance, on open account or nothing paid, by sea on a paper bill
  (an eBL switched to paper included), the delivery order waits for an original in the importer's hands: the importer
  records the bills received. The goods in first, its bank's shipping guarantee stands in (not while the seller keeps
  the bills for a balance); once the bills come, one goes to the agent, which returns the guarantee. Released by telex,
  none is needed. Tests: `server/test/bills-in.test.ts`; live: `balance.cjs`.
- **Row 13, bulk on a chartered vessel.** By sea on a paper bill, the importer chooses at opening between goods in
  containers and bulk on a chartered vessel. In bulk, the transport document is a charter party bill of lading, with no
  containers, and the seller's weight certificate stands in for the packing list. Under a credit, the check asks that the
  bill say it is subject to a charter party and give its date (UCP 600 Art. 22 a); the banks don't examine the charter
  party itself (Art. 22 b). Tests: `server/test/bulk.test.ts`; walks: `bulk`, under every payment.
- **Row 14, one multimodal document.** By road, the importer chooses at opening between the truck's road consignment
  note and one multimodal bill of lading from origin (by sea to a GCC port, then by truck; FIATA FBL, usually). The
  multimodal bill is the file's transport document in place of the consignment note, called for under a credit (UCP 600
  Art. 19), and a document of title: its originals go by courier or through the banks, not with the truck. Tests:
  `server/test/multimodal.test.ts`; walks: `multimodal`, under every payment.
- **Row 15, other exemptions.** One mechanism for every basis the law gives: PAI's industrial exemption, KDIPA, military
  (GCC CCL Art. 102), diplomatic (Arts. 99–101), charities (Art. 104), goods returned and goods returned after repair
  (Art. 105, the duty on the value the repair added). Each is recorded with its body's reference and day; the sheet
  cites it and the estimate leaves out what it covers. Tests: `server/test/duty-exempt.test.ts`; live: `exempt.cjs`,
  `plant.cjs`.
- **Row 16, no commercial value.** A choice at opening beside the ways of paying: no deal and no payment, the supplier's
  proforma invoice states the value for customs, and the duty is estimated on it. Tests: `server/test/ncv.test.ts`;
  live: `samples.cjs`.
- **Row 17, the supplier's forwarder sending its documents.** From its link, the supplier hands its document request to
  its forwarder at origin (one on Sila, or named by its e-mail). The forwarder gets its own link and sends the
  supplier's shipping documents for it, as the supplier gives them over: they stay the supplier's, issued by it, and
  are marked as sent for it. The proforma and the bill of exchange stay the supplier's own to send. What the supplier
  is asked for later reaches the forwarder too; the supplier waits meanwhile and can take the request back to send the
  rest itself. Tests: `server/test/seller-forwarder.test.ts`; walks: `seller-forwarder`.

### 5.3 Out of the MVP (decided)

Express couriers and post; temporary admission and ATA carnets; transit through Kuwait to Iraq; Kuwait's free trade zone,
bonded warehouses and re-export; individuals' personal imports; the importer declaring itself; what follows the
filing (inspection outcomes, the agencies' releases).

## 6. Every choice on a file: who makes it, from where, how it is corrected

The owner's question (27 October): a choice made at opening by the importer alone fails wherever another party makes it
in practice, or the facts change afterwards. Each choice below is made by the party that makes it in practice, from
where it works on Sila: an account, or the link its request came with (a supplier, a forwarder, a line or a bank needs
no account to act on its file). Rows marked **built now** are phase 1 of `READY-PLAN.md`.

| Choice | Who makes it in practice | On Sila | Corrected after opening | What follows a change |
|---|---|---|---|---|
| The goods (their tariff lines) | The buyer orders them; the seller's invoice lists them | The importer at opening (a broker for its client); the invoice's lines replace the estimates | The importer re-codes each line until the declaration is approved | The approvals follow the lines; open requests follow; what was sent stays |
| Country of origin | The seller's invoice states it; the chamber certifies it | The importer at opening; each invoice line carries its own, checked against the certificate | **Built now:** the importer, before the declaration | The certificate of origin's form follows (GCC, Arab, other); the origin check reads it again |
| How the goods travel (sea, air, road) and the post | Whoever contracts the carriage: the buyer under E and F terms, the seller under C and D | The importer at opening | **Built now:** the importer, while the transport document isn't in and no credit fixes it | The transport document, the delivery order and the agent at arrival follow; the bill's kind, bulk and multimodal reset |
| Departure and arrival dates | The carrier's booking | The importer at opening; the transport document's dates replace them | Any party on the file, until the goods are released | Due dates follow; everyone on the file hears |
| Delivery terms (Incoterms 2020) | The sales contract | The importer at opening; the invoice's named place fills in | The importer | The freight invoice, the insurance certificate and who books the carriage follow |
| Payment (and a collection's terms) | The sales contract | The importer at opening | The importer, while no bank acts on a credit or collection; **built now:** to and from goods of no commercial value, tested | The payment's papers follow (proforma, credit, bill of exchange) |
| Drawing under a credit already issued | The importer and its bank (partial shipments, UCP 600 Art. 31 a) | The importer at opening | **Built now:** the importer, while the file's own credit isn't in; a file a broker opened is drawn by the client once it names the supplier | The file takes the credit's copy and bank; the supplier is asked for what the credit calls for |
| The deposit | The seller's proforma | The supplier on its proforma, from its link | The supplier corrects its proforma | The balance's due follows |
| The bill's kind by sea (eBL, paper, sea waybill) | The sales contract or the credit; the shipper asks the carrier | The importer at opening | The importer until the bill is in | An eBL draft goes when the bill becomes paper or a sea waybill |
| Bulk on a chartered vessel | Whoever charters: the buyer under FOB and FAS, the seller under CFR and CIF | The importer at opening | **Built now:** the importer; the seller from its link under C and D terms; the bill's issuer from its link; while the bill isn't in | The charter party bill of lading and the weight certificate replace the liner bill and the packing list |
| One multimodal bill by road | Whoever books: the seller under CPT, CIP and DAP, the buyer under FCA; the forwarder issues it | The importer at opening | **Built now:** as bulk, while the transport document isn't in | The multimodal bill replaces the road consignment note, with its originals |
| Telex release | Buyer and seller agree; the shipper surrenders the originals at the carrier's origin office, usually once paid | The importer at opening | **Built now:** the importer agrees it before the bill is in; the holder of the originals records the surrender at release, in place of a courier | No original goes to the importer; the agent issues the delivery order on the carrier's release |
| Who books the carriage, and the forwarder | By the terms | Under E and F terms the importer; under C and D the supplier, from its link | The importer, while its forwarder sent nothing; the supplier, while the transport document is still to send | The transport document and the freight invoice move to the new forwarder |
| The supplier | The buyer | The importer | The importer, while the supplier sent nothing | The new supplier gets its own link |
| The supplier's forwarder sending its documents | The seller | The supplier, from its link | The supplier takes it back | The forwarder's request follows |
| The broker | The importer appoints it; the broker accepts each shipment | The importer | The importer, to another appointed broker | The new broker accepts or declines |
| Who arranges the clearance | The importer leaves it to its forwarder, the line, or the supplier under D terms | The importer at opening | **Built now:** the importer, while the file has no broker | The party asked names the brokerage; the importer signs its appointment |
| The agent at arrival | The carrier's agent at the port or airport | The importer, or its forwarder in Kuwait | The importer, until the agent sent its delivery order | The delivery order's request moves |
| The banks | The importer's bank: the importer; the seller's: the seller | The importer; the supplier from its link | The importer, until a bank issued the credit; the seller, any time | The bank's link follows |
| To customs before arrival | The importer (its broker, where the appointment consents) | At opening | Any time before the declaration | Customs' desk shows or drops the file |
| Documents sent automatically | The importer | At opening | Any time | What waits goes now |
| Optional documents | The importer | At opening | The importer asks for more | The owner is asked |
| Exemptions | The body that grants it | The importer records the body's decision and reference | Recorded once, with the reference | The document leaves the file; the duty estimate leaves out what it covers |
| Currency | The seller's invoice | The importer at opening; the invoice's currency governs | Follows the invoice | The duty estimate converts at the invoice's currency |

## 7. Every configuration against practice: what Sila hadn't accounted for (27 October, night)

Each dimension the walks combine (payment, Incoterms rule, carriage, post, goods, seller, who books, who arranges the
clearance), read cell by cell against how the trade does it, and each suspicion checked in the code. What holds is not
listed; what doesn't is below.

| # | Configuration | Practice | Sila today | Outcome |
|---|---|---|---|---|
| 1 | EXW, and FCA outside the banks, with no forwarder named | The buyer's own carrier issues the transport document to the buyer (Incoterms 2020 EXW A6/B6, FCA A6); under FCA a credit or collection has the carrier issue an on-board bill to the seller (the FCA option) | The supplier is asked for it | **Build:** the importer's document under EXW, and under FCA unless the banks take it through the seller |
| 2 | Foreign goods bought from a trader in another GCC state, shipped by sea or air (Dubai re-exports) | Duty is collected once, at the first point of entry into the GCC: goods cleared there carry that declaration, and Kuwait doesn't charge again; goods from a free zone weren't cleared, and pay here | The first entry's declaration is asked only by road through Saudi Arabia | **Build:** the first entry's declaration, optional, for non-GCC goods shipped from another GCC state by sea or air; where it shows the duty paid, the estimate leaves the duty out |
| 3 | Goods sold while at sea, to another Kuwaiti buyer | The bill is endorsed (or the eBL transferred) to the new buyer, which clears the goods in its name | A file keeps one importer for life | **Owner decides:** hand the file to the buyer (its broker, its papers, its customs code), the seller's record staying with the first importer |
| 4 | The carrier changes the port of discharge after loading (port omission, Shuwaikh to Shuaiba) | The carrier's notice names the new port; the delivery order is issued there | No post changes once the transport document is in | **Build:** the post changes within the mode until the declaration, with the carrier's notice |
| 5 | Bulk under an electronic charter party bill | Issued electronically today (CargoX, BIMCO's eBL) | Bulk only on paper | Phase 2 (CargoX as the baseline) |
| 6 | Under a credit: transhipment, and the insurance's risks | The credit may prohibit transhipment (field 43T; a bill covering the whole carriage still complies, UCP 600 Art. 20 c); it names the risks to insure (Art. 28 h); CIP needs ICC (A), CIF at least ICC (C) | Neither is read nor checked | **Build:** the bill's port of transhipment, the insurance's clauses, two rows in the credit check |
| 7 | EXW under a credit or a collection | The seller can't present a transport document; ICC points to FCA (Incoterms 2020, introduction) | Opens without a word | **Build:** the opening says so, and offers FCA |
| 8 | The supplier hands its document request to the very forwarder the importer named (FOB, the buyer's nominated forwarder) | Common: the nominated forwarder handles the seller's export papers too | Untested | **Test** |
| 9 | A file opened after the goods arrived | The importer comes to Sila with the goods at the port | The walks open every file before departure | Phase 3 (defects) |
| 10 | Arab or GCC origin through a trader in a third country (third-party invoice, a free zone on the way) | The rules of origin set conditions on direct consignment and third-party invoices | The origin check doesn't read them | **Verify** against the GCC and GAFTA rules of origin before building |
| 11 | The importer's licence and the goods | The commercial licence's activities may not cover the goods | Not read | **Verify** with the Ministry of Commerce's licence rules |
| 12 | Dalprodukt cargo at Doha Port | Moves on the dalprodukt's manifest, not a bill of lading | Treated as any sea file | Out of the MVP (Doha Port is outside the pilot) |
| 13 | A deposit by transfer, the balance under a credit or a collection (30% in advance, 70% at sight) | Common with Asian suppliers | A deposit only when the whole is paid in advance | **Owner decides:** build it with the credit's and the collection's flows, or keep the two apart |

Sources: [Maersk, inland services in Kuwait](https://maersk.com/local-information/imea/kuwait/local-solutions/inland-services);
[Kuwait e-government, PAI customs exemption](https://e.gov.kw/sites/kgoenglish/Pages/Services/PAI/RequestApprovalExemptionFromCustomsExemptionCustomsDuties.aspx);
[Kuwait e-government, PAI machinery](https://e.gov.kw/sites/KGOenglish/Pages/Services/PAI/MachinesImportApplying.aspx);
[Kuwait Times, customs and PAI on e-payment of exemptions](https://kuwaittimes.com/article/48776/kuwait/other-news/customs-and-industry-authority-discuss-e-payment-system/amp/);
[FIDI Kuwait import guide](https://asiantigersgroup.com/wp-content/uploads/2025/07/import/KUWAIT%20Import%20%E2%80%93%20FIDI%20Customs%20Guide.pdf);
`TRADE-FLOWS.md` §2–5, §10.
