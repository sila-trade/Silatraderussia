# Facts layer: one function per fact, and nothing else reads the state (17 November 2026)

The owner, 9 November: "everything should be part of functions so it adjusts automatically and doesn't grow stale or
wrong". The owner, 17 November: fix it at the level of the architecture, not by patching, and say why it isn't done.

## Why it isn't done

The consolidation of 9 to 15 November took the facts the audit of 9 November had found (the transport document,
shipped, arrived, the checks by name, who may act) and guarded those patterns (server/scripts/check-facts.mjs). Every
other fact stayed where it was: read straight from the stored data, separately in each place that needs it. The guard
never looks at those reads, so they passed, and the consolidation was marked done when its own counters reached zero.

Measured on 17 November with a type-aware scan (server/scripts/check-reads.mjs, the fields classified in
docs/build/facts-fields.json): **3,725 reads of state fields outside the fact functions, in 125 files**
(docs/build/reads-baseline.json; a chain such as `s.bankHold.released.to` counts once per link, so the places are
fewer). The largest: plan.ts 1,072 (each party's next step), policy.ts 375 (who may act), bank-words.ts 173,
procedure.ts 135, link-words.ts 107. By area: money and banks 1,032, originals and title 853, document rows 777, the
file's stage 565, the declaration and customs 498.

Every defect of manual run E1 sits in those reads: the origin compared with itself (D793), a flag that reached the
checks but not the importer's step or the broker's signing (D797, D798), the form and the server each deciding a line's
code (D799), a passed deadline shown on a document sent back (D800), "needed" said of a document the file never asked
(D802), and "Record the originals received" offered while the key facts, rightly, have one original with the agent:
policy.ts reads the stored "received" field, the key facts ask bills.ts originalsAt.

## The architecture

Four layers, each reading only the one below it.

1. **Stored data** (types.ts). Written by the actions (actions.ts) only, as now.
2. **Facts.** One function per fact, in its area's home module. Only these, the actions (which write the data) and the
   projection of who sees what (view.ts) read a state field.
3. **Rules.** Who may act and what each step waits for (policy.ts, procedure.ts, process.ts): they read facts, never the
   stored state, so a button and the line beside it can't disagree.
4. **Words and pages.** Each party's next step (plan.ts), the sentences (*-words.ts), the page models (*-page.ts,
   *-card.ts, file-page.ts), the e-mails, the screens (components, app): facts and rules only.

A **recorded value** needs no rule and is read freely: a document's number, date, vessel or lines as printed, the file's
goods, terms, mode and the parties named on it. A **state field** says where something stands (a row's state, its
deadline, who sent it back, where the originals are, the declaration's stage, a bank's hold, a credit's cancellation,
the order's answer): it means something only by a rule, and is read only by its fact function.

| Area | Home (facts) | State fields (first list) |
|---|---|---|
| Document rows | engine.ts, rows.ts (new) | a row's state, document, deadline, who asked, who sent it back and why, held, amendment asked; a document's version; requests and questions |
| Originals and title | bills.ts | the originals, their sending, return and holder; the shipping guarantee; who the goods were handed to; the eBL's holder |
| Declaration | declared.ts (new) | the declaration's stage, approval, filing, numbers, release, disposal, examination, duty; customs' side of the file; releases |
| Money and banks | money.ts (new), bank.ts | the bank's hold, settlement and release; financing; the collection; the credit's cancellation; the advance; a bank set's acts, receipt, waiver and shortfall; a credit's amendment |
| The file's stage | arrival.ts, stage.ts (new) | cancelled; the order's answer; turned down; the broker asked or declined; what was sent and asked; clearance; the dates compared with today (arrival.ts) |

The agencies' side is out of this work (the owner, 17 November).

## Steps

0. **Inventory and guard.** The scan runs in `scripts/check.sh` beside the other guards. Every field of the file's types
   is classified, state (with its area) or recorded (docs/build/facts-fields.json); a field added to types.ts and not
   classified fails the check, so nothing new escapes. The reads of state fields outside the homes are counted per file
   (docs/build/reads-baseline.json): a count may fall, never rise.
1. **The facts, area by area.** From the reads, the questions the readers ask; each answered once, in its home, with a
   test of its rule. Where a fact function exists already (originalsAt, dueOf, isOpen, hasArrived), it becomes the only
   answer; where two exist, one goes.
2. **The readers onto the facts.** Area by area, document rows and originals first (E1's defects), then the declaration,
   money and the file's stage. In each area: the rules first (policy.ts, procedure.ts, process.ts), so every button reads
   the facts; then plan.ts; then the words and pages; then the screens. Each area ends with its count at zero,
   `scripts/check.sh` passing and the walks passing.
3. **One list of what is open on a file.** The flags, asks, corrections and waits, each with who acts on it, from one
   function; each party's next step, the broker's signing step, the checks card and the e-mails read it. A new flag then
   reaches every one of them by itself (D797, D798).
4. **Rules that hold at every step of every walk**, for every party, checked by the walks:
   - nothing is offered that the facts make pointless (no "record the originals received" once one is with the agent);
   - nothing is called needed that the file doesn't ask;
   - no deadline is shown that no longer applies;
   - a change is said only where the value changed;
   - an open flag the importer can act on is in its next step and in the broker's signing step.
5. **Exceptions in the walk generator**, so every configuration meets them by machine: the wrong document in a slot,
   the wrong origin, a changed price, a corrected version, a document the file didn't ask, a changed code, a document
   sent back after its deadline.
6. **Then:** E1 run again by hand; E2 to E12 as a sample, no longer the net; a release to Test on the owner's word.

Done means: every area's count at zero, the walks passing with step 4's rules, and E1 run again with nothing found.

## Step 7: one table of what each document states (the owner, 18 November)

The owner, on D873 to D877: "ensure that the system around it works identically and well", not tests around one
planted value. What a document states was written in six places that tests kept in step: the reader's lists
(server/src/reader/fields.ts SCALARS, EXTRA, TYPED, AS_FIELD), the form's own asks (entry-rules.ts FORM_ASKS,
STATES_AMOUNT), what the form marks required (entryMissing) and what it refuses (entryProblem), and the form itself
(entry.tsx, 37 branches by type). A field in one and not another was a defect each time: a bill of exchange's amount
read nowhere and asked nowhere (D873), an inspection report's day of inspection (D874), a draft's tenor (open).

1. **The table** (web/src/lib/sila/doc-fields.ts): for each type, each field it states: its key, its widget, its label,
   when the form shows it, when it is required and what the sender is told then, and whether the reader reads it or
   the sender types it.
2. **The reader from the table**: the fields it reads per type are the table's; fields.ts keeps only how each field is
   read (its spec).
3. **Required from the table**: entryMissing and the required part of entryProblem are one loop over the table's rows;
   what remains in entryProblem is what a value must be (an IBAN's digits, a date's order).
4. **The form from the table**: entry.tsx draws the rows; its widgets are a closed list the compiler holds complete.
5. **One test over all of it**: every type, every row: the reader reads it or it is typed, the form draws it, it is
   marked and refused while required and empty. No planted values.
6. **The reader's confidence**: a value read by a loose match (a label run on, a number from a sentence) is never read
   with full confidence, so the sender confirms it.

## Progress

| Day | Done | Reads left |
|---|---|---|
| 17 Nov | Step 0: the scan and its baseline in `scripts/check.sh` and CI | 3,725 |
| 17 Nov | Originals and title at zero: every rule, sentence, page and screen asks bills.ts (where the originals are, the guarantee, the draft bill, the eBL). Found on the way: "the bill is being amended" answered three ways, now one (billAmending, the action's answer). The scan widened to the server (its routes, e-mails, jobs, the eBL exchange); its reads of the other areas entered the baseline once | 2,901 (money 1,028, rows 780, stage 569, declaration 524) |
| 17 Nov | Document rows at zero: rows.ts holds where a row stands, its document, where it came from, its versions, its records, and customs' questions and the requests. Found on the way: every screen but two read a row's stored deadline, not the deadline as it stands (D800's class, still live on the step lists, desks, sheet and guide lines); plan.ts had its own "late" rule; file-page.ts re-derived "the reason while it applies" twice; the newer version of a document was found by hand in nine places | 2,099 (money 1,028, stage 558, declaration 513) |
| 17 Nov | Declaration at zero: declared.ts holds where the declaration stands (being prepared, approved, filed in customs), its release, disposal, examination and duty, and customs' side of the file (shared before arrival, declined, reached the post, reviewed, questions). It sits in its own module because the catalogue's stage names read it and engine.ts reads the catalogue | 1,586 (money 1,028, stage 558) |
| 17 Nov | The file's stage at zero: stage.ts holds cancelled, opened once shipped, the order's answer and its change (orderOf moved there), the broker awaited, asked or declined, who arranges the clearance and the broker it named, the parties that turned the file down, and what went ahead. The planned dates are recorded (read for what they say); every comparison with today is in arrival.ts (departureCome, departureAhead, departurePassed, daysToArrival, arrivesWithin, arrivalDayOf), and check-facts' arrival rule now catches the sailing date and day counts too. Found on the way: "due to ship" was decided three ways (from the moment, from the next day, and the bar's own); "days to arrival" was written out in three desks; two rules read any supplier's answer to the order rather than the file's supplier's | 1,028 (money 1,028) |
| 17 Nov | Money and banks at zero, and with it every area: money.ts holds the goods consigned to a bank and their release, the banks' part settled, a release recorded from outside Sila, the financing and the bank's answer, the credit's cancellation and its outcome, the collecting bank's answer (collectingOf moved there), the advance, and a set presented to a bank (its acts, the advice, the answer at maturity, the waiver, the instruction on unpaid documents, what it is short of); bank.ts adds the unpaid instruction's kind. No rule was wrong here: the collecting bank's answer was read by hand in eleven places and the unpaid instruction's kind in eight, now one function each | 0 |
| 17 Nov | Step 3, the checks' part: open.ts flagsOnFile lists what the checks leave open, each finding with who settles it and whether it holds the approval; the importer's step, the broker's signing step, what a party has to do and the morning e-mail read it. Found on the way: a code that differs from the file's reached none of them (D805) | 0 |
| 17 Nov | Step 4: the walks hold every step, every party's screens, notices and e-mails, to the five rules. Four were proven by undoing their fix and seeing the walks fail: nothing called needed that the file doesn't ask (D802); no deadline shown, and no file called overdue, for a document sent back after its deadline (D800; the rule restates the deadline from the record, not from the fact it checks); an open flag in the importer's step and the signing step (D797, D798, D805). Nothing offered that changes nothing: the act's footprint on the whole state, messages included; D804's own class (an offer the facts make pointless) is held by the reads guard, every button's rule reading the facts. No change "from a to a" (D803): its unit tests hold it; the walks' goods never change code under the same name. Found on the way: the quick lane before a commit checks no screen, so a screen rule proves nothing until a run with SILA_WALKS=full | 0 |
| 17 Nov | Step 5: the walk generator takes E1's exceptions as turns for every payment and carriage: the invoice's origin, or its codes, other than the file's, settled by the importer either way; prices under the proforma's; the packing list sent in the invoice's place; a document sent back after its deadline; with the corrected version and the document the file didn't ask, already turns. Found on the way: the broker's sheet said the difference twice (D807); a corrected invoice went to the collecting bank on its own after the collection was paid (D808); the goods taken onto a sibling code were named "Photovoltaic", which led to a pass over every name in the tariff (D809, D810) | 0 |
| 17 Nov | Step 6, E1 again by hand (SF-26-01024, every party's screens and e-mails, from opening to the release): eleven defects, each fixed at its fact with a test that fails without it (D812 to D822). Three were one fact read several ways: whether a file is still open (now policy.ts openFor), a decision on a document back with its sender (open.ts), the importer's agreement to a price (kept as the differences agreed). Two are for the owner: whether a document added beyond the checklist is checked (Q1), and how a corrected version of an added document reaches customs (F11) | 0 |
| 18 Nov | Step 3 finished: it had been done for the checks' findings alone and marked done. The steps taken past something still open (twelve kinds) now have one table (went-ahead.ts) that the action recording them, who sees them, their history line and every party's page read; a kind recorded and not listed, or listed and shown nowhere, fails the build and the walks. Found on the way: what was kept was the words said to the one going ahead ("You haven't confirmed…"), read so by the importer, and the declaration's went into the supplier's history (D879) | 0 |
| 18 Nov | Step 7, parts 1 to 5: one table per document type (doc-fields.ts); the form, signing's marks and refusals and the reader read it, and one test holds every type and every row to it (D880). Found on the way: fields read and shown nowhere (a certificate's reference and production date, a licence's BIC, a flight or plate on every mode, an invoice's issuer, a packing list's totals), an approval's models needed and never refused, a report and a credit's documents refused and never marked, a bill's originals held three ways. Part 6 the same day: how sure the reader is of a value is how it found it, one table (rules.ts WAY), every value naming its way; a currency from the € signs in a text, a port run on over three lines, a country found in a sentence and a ministry off a letterhead had all read as sure (D881) | 0 |

## Pace

About a week of work alone, reported daily with the count. Steps 0 and 1 for document rows and originals come first;
E1's open defect (the originals button) is fixed by step 2, not before.
