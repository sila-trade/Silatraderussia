# The workflow corpus

The order an import runs in, as the trade runs it, and the check that Sila keeps to it. The requirements registry
(`../regulation/`) says what a shipment needs; this says when each step may happen and after what.

| File | Holds |
|---|---|
| `flows.ts` | The orders: for each step, what must have happened first (`after`), under which choices the file was opened with (`when`), why, and the step of `docs/build/TRADE-FLOWS.md` and the rule it comes from. The events in words |
| `trace.ts` | What a file shows has happened, as events (`observe`), and the choices a file was opened with (`choicesOf`) |
| `check.ts` | A walk's trace (the step each event first held at) and the orders it broke (`breaches`) |
| `table.ts` | Each configuration's chronology, for the reviewed table `docs/build/WORKFLOW-TABLE.md` |
| `combos.ts` | The configurations to walk, generated: every combination, or a set meeting every pair of choices |
| `sees.ts` | Who must never see a document (the routing matrix's hard rules), and the documents a party sees against them |
| `messages.ts` | What is wrong with the notices and e-mails a step sent about a file: twice, to a company with no part, a per-file e-mail to customs or an agency, news of a document the one told can't see |

## What brings an order in

The choices made when the file is opened: the payment (advance, open account, documentary collection, letter of
credit), a collection's terms (against payment or against acceptance), the mode, the bill's form by sea (paper,
sea waybill, eBL), and who books the carriage (the seller under C and D terms, the importer's forwarder under E and F).
An order with no `when` holds for every file.

## Where it is enforced

- `server/test/journeys.test.ts` walks every payment by every form, each party acting when its own next step tells it
  to, at several paces: as told, the importer naming its bank late, the bank taking the collection on late, and the
  importer paying only after the goods arrive. `journeys-pairs-<k>.test.ts` (four shares, run side by side) add walks generated from the choices a file is
  opened with (payment, Incoterms rule, carriage, goods, seller, pace: `combos.ts`) until every pair of their values is
  met by some walk. Its paces include the turns a file takes when someone says no, each taken once and then walked to
  the end as Sila tells each party: the invoice sent back for correction, the broker declining the shipment, a question
  from customs, a credit's documents refused (waived, or presented again corrected), a collection unpaid and presented
  again for less, an accepted draft unpaid at maturity, the bank declining the collection, the credit amended at the
  importer's request and the amendment accepted, the supplier declining the order or the forwarder the booking and the
  importer naming another by its e-mail (registering and verified by Sila where an eBL passes through it), the file
  cancelled once the order falls through, a file whose credit is issued cancelled through its bank with the seller's
  agreement (or the seller keeping the credit, and the file running on), and the arrival moved by the carrier's side once the goods are under way.
  `journeys-regulated-<k>.test.ts` (three shares) walk goods that bring in each import requirement of the registry (the
  agencies' approvals, certificates and permits, by tariff code, origin, mode and arrival date) paired with the carriage,
  seller, payment and agencies' pace, and check that every requirement is brought in by some walk; prohibited goods and
  goods of a barred origin open no file. `journeys-turns-<k>.test.ts` (four shares) walk every turn a file can take
  (each decline, return, ask, agency outcome, measure, ban, rule change, cancellation and deletion stage, correction of
  its details) paired with every payment, carriage, way of booking, broker and the other choices it can be taken with.
  Before a commit a fixed fifth of the generated walks runs, and one walk per turn; all of them, with the screen checks
  below, at the release gate. A cancelled file must leave no link asking and every party told. Every walk is checked
  against every order that holds for it, and every order must be reached by some walk. At every step, what the
  broker's screen and each sender's screen hold a step for must be what Sila holds it for; nobody sees a document the
  routing matrix says they never should (`sees.ts`); and each notice and e-mail goes once, to a company with a part in
  the file, and says what is true for it (`messages.ts`). `walk-guards.test.ts` shows each guard a planted defect.
- `server/test/workflow.test.ts` holds the orders to their form (events Sila records, a step and a rule each, no circle
  under any configuration) and the chronology to the reviewed table: a change fails until the table is reviewed and
  rebuilt (`npx vitest run test/workflow.test.ts -u` in `server/`).

## Adding an order

Write it in events `observe` records (`recorded` in `trace.ts` lists them), cite the step of TRADE-FLOWS.md and the
rule, and say under which choices it holds. Run the journeys: a walk that breaks it is a defect in Sila (a party told
or allowed to act too early), unless the walk itself acts out of turn. Then rebuild and review the table.
