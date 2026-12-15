# What the tests reach in the rules core (22 Oct)

Step 2.6 of the coverage plan: every line and branch of the rules core (`web/src/lib/sila/`) that no walk reaches,
shown either walked or out of reach. This is where it stands after the release of 22 October. What is left is listed
below, with the turn that would walk it.


## Every rules-core file under the floor (15 December)

The floor listed twelve files by hand; the other 194 files of `web/src/lib/sila` could lose their tests unseen (audit
SR-12). Now every file the coverage run loads has a floor, and one without a floor fails (`coverage-floor.mjs --add`
writes it for a new file and leaves the others' as they are). The new files' floors are what the core lane reached on
15 December less half a point; the twelve kept theirs. The whole core reaches statements 90 %, branches 80.7 %,
functions 85.9 % (the total of all 206 files now, not of the twelve).

## The floor once the act table leads every file outside the banks (24 November)

Every step outside the banks is drawn from the act table now (`docs/build/PROCESS-MODEL.md`), not from `plan.ts`'s
hand-written states, which still draw the bank files until they move too and are then deleted. What the core tests
reach in `plan.ts` fell (statements 93.5 → 90.5, branches 80.1 → 77.1), and in `agency.ts` the line the old step said
of an agency's decision (statements 89.2 → 88.3). The floor is those numbers less half a point (CI release run 399).

## The floor after the MVP set the agencies aside (27 October)

The MVP sets aside the agencies and what follows the filing (`MVP-PLAN.md` §1, decided 27 October): the walks no
longer act as an agency or go past the declaration, and that code stays built behind its switches, tested by the
agencies' own tests with the switches on. What the core tests reach fell in three files: `agency.ts` (statements 91.8 →
89.2, branches 75.4 → 71.2, functions 92.1 → 81.5), `procedure.ts` (branches 87.9 → 86.7, functions 83.4 → 82.7) and
`plan.ts` (statements 93.8 → 93.5). The floor (`server/scripts/coverage-floor.json`) is those numbers less half a point;
every other file's floor rose to what it reaches now. Turning the agencies on again brings their walks back, and the
floor back up with them.
## The floor on Russia's rules (25 November)

The document packs and the agency tests built on the earlier market's goods were deleted with the Russian adaptation, and
with them what reached the goods' own checks: the core tests fell under the floor in `agency.ts`, `engine.ts`,
`procedure.ts`, `actions.ts` and `parties.ts`. The checks only the earlier market's agencies used (`lines-give`,
`covers-batches`, `covers-models`, `on-file`) are gone; Russia's goods checks are tested on Russia's goods
(`server/test/goods-checks-ru.test.ts`: the veterinary certificate, food of animal origin in date, a certificate of
analysis per batch, medicines, radio equipment's type approval, the advance's account, the live-animal post), and the
record's order, the rules' release order and the identifiers in memory (`server/test/record-order.test.ts`). Every
file is back at or over its floor, none lowered; the floor is now what the core tests reach, less half a point.

## How it is measured

- **The walks:** `node server/scripts/walk-coverage.mjs` runs every walk in full (every step's screens checked) with v8
  coverage on the rules core, then lists by file the functions never called, the steps (`title:` lines of `plan.ts`)
  never shown, and the lines and branches never reached, by function. The run of 22 October: 19 files, 4,067 tests,
  all passing.
- **The other core tests** (the targeted rules tests beside the walks), run with the same coverage and merged with the
  walks' run, to tell what only a targeted test reaches from what nothing reaches.
- Not measured here: the database lane (it reaches the core through the server), the live suites (through the screens).

## The numbers

Statements / branches / functions covered, in per cent. "Functions" counts every function the file defines, the
callbacks inside the rules among them. Walks alone: 22 Oct → 23 Oct, after the planted defects (2.6b) and the banks'
orders (2.6c): 4,271 walks.

| File | Walks alone | Walks and the other core tests |
|---|---|---|
| actions.ts (the commands) | 89.3 / 76.9 / 87.8 → 89.3 / 77.2 / 88.0 | 94.8 / 85.7 / 94.9 |
| plan.ts (each party's step) | 96.5 / 83.5 / 93.2 → 97.5 / 84.3 / 93.8 | 96.7 / 84.2 / 93.2 |
| policy.ts (who may act) | 80.4 / 81.5 / 82.6 → 80.5 / 81.4 / 82.6 | 89.9 / 89.8 / 90.3 |
| bank.ts | 91.0 / 83.2 / 89.0 → 91.5 / 84.3 / 89.8 | 92.0 / 85.8 / 90.3 |
| procedure.ts (the order of acts) | 75.7 / 76.2 / 70.2 → 76.0 / 76.6 / 69.6 | 89.9 / 89.2 / 84.2 |
| agency.ts | 84.1 / 63.6 / 82.0 → 84.4 / 65.1 / 82.7 | 92.6 / 78.1 / 93.3 |
| view.ts | 78.8 / 80.7 / 74.5 → 81.4 / 81.3 / 76.5 | 90.1 / 89.5 / 87.9 |
| engine.ts (checks, reading) | 76.2 / 65.3 / 68.1 → 81.7 / 69.5 / 77.8 | 95.5 / 86.5 / 93.4 |
| parties.ts | 77.3 / 74.3 / 80.0 | 98.2 / 90.8 / 100.0 |
| credit.ts | 43.6 / 32.0 / 58.3 | 96.4 / 64.5 / 100.0 |
| originals.ts | 100.0 / 92.3 / 100.0 | 100.0 / 92.3 / 100.0 |
| review.ts (verification) | 84.1 / 66.4 / 83.9 | 92.6 / 78.3 / 89.3 |
| **All twelve** | **86.2 / 76.2 / 82.1 → 87.3 / 77.2 / 84.4** | **94.4 / 85.3 / 93.1** |

1,094 lines and branches are reached by no core test: 213 of them in `planOf` (the steps), the rest across 257 other
functions.

## Steps no test shows

Eight of the step texts a party can be shown appeared in no walk and no test (line numbers as measured on 22 October). What each turned out to be:

| Line | The step | Verdict | The turn that walks it |
|---|---|---|---|
| plan.ts 310 | "Confirm the (field) on your (document)" | Unreachable on the real platform: only the retired demo's seed opens a field to confirm after upload. The sender confirms what Sila read with low confidence in the upload form, before signing (Autofill), so no command opens a review. It goes, with `resolveReview`, when the demo is retired. | None. |
| plan.ts 504 | The seller's "Present the documents to (bank)" (a set it made, not presented) | Shadowed before the declaration: while Sila's pre-check holds the presentation, the step "Sila's check found a problem" leads and offers the same act (present the set or as they are); without a hold the documents go with the last of them. Reachable only after the declaration. To decide: keep it for that case, or let the pre-check step serve both. | A file declared before the seller presents, its presentation held. |
| plan.ts 550 | "Corrected: they go to (bank) again" | Walked since 22 Oct: a refusal under a credit that names the invoice, with notice of return; the seller corrects it at once, and the documents go again once the bank records them returned. | The "returning, invoice named" turn. |
| plan.ts 554 | "(Bank) returned the documents" (credit) | Walked since 22 Oct, and a defect fixed on the way: under a refusal "returning the documents" (UCP 600 Art. 16(c)(iii)(c)) the corrected documents went again before the bank had sent the first back, so the return was never recorded. They now go again once it is. | The "refused, returning" walks, by every carriage. |
| plan.ts 912 | "Waiting for (bank)'s release" (goods consigned to the bank) | Possibly unreachable: walked by air under a collection, the bank's release of the documents gives its release for the goods in the same act ("Severny Kapital Bank gave its release to Gulf Maritime Agencies for you"), and until then the bank's own step leads. To confirm for a credit, then remove the branch if no state reaches it. | A credit by air or road with goods consigned to the issuing bank, settled. |
| plan.ts 934 | "Waiting for the original bills of lading" | Reachable only after an eBL is switched to paper under a credit or a collection (the one place Sila records the originals travelling through the banks), then returned unpaid. For a paper bill from the start, the broker reads the same from another branch ("Waiting for an original bill of lading", walked). The two should become one. | An eBL switched to paper under a collection, then unpaid and returned; then merge the branches. |
| plan.ts 1156 | "(Agency) asks for (n) documents" (the importer passes the ask on or sends the documents itself) | Unreachable, removed on 22 Oct: the branch at line 292 already leads with every open ask owned by the importer or its broker, with the same title and actions (walked in the customs and agency ask turns). | None. |
| plan.ts 1520 | "Next: (document)" (a document made from another, while the other is open) | Unreachable in practice, never reached in 4,067 walks. Of the documents it is made from (the test reports for the conformity document, the safety data sheets for the chemicals approval, the proforma for the credit), each can be sent as soon as it is asked for, so while it is open its owner's step or "Waiting on" leads; held for a credit or an advance payment not yet in, "Waiting for the letter of credit" or "Waiting for the payment" leads. Kept as a safe wording. | None. |

### Where they stand on 23 Oct

Six step texts no walk shows (line numbers as of 23 Oct):
- `plan.ts` 323, confirming a field Sila read: the retired demo's, as above.
- 523, the seller presenting a set it made: shown only after the declaration, as above.
- 572, "(Bank) refused the documents" for a document someone else issued: walked since 23 Oct by the "named-bill" turn
  (the bank names the bill of lading; its issuer is asked for an amended copy in the seller's name). Its wording was
  wrong for that case: it told the seller to correct the carrier's bill. It now says who is asked, and the seller waits.
- 945, "Waiting for (bank)'s release": reachable only where the goods are consigned to a bank other than the one the
  documents went through (URC 522 Art. 10): marked in the code with that reason; no walk consigns them so.
- 967, "Waiting for the original bills of lading": as above.
- 1544, "Next: (document)": as above.

Removed as dead on 23 Oct: `bankConfirmed` (`banks.ts`: a bank's own domain is checked where it joins) and
`releaseGroup` (`view.ts`: replaced by `releasePlan`).

## Commands and rules no core test calls

- **Reached by the database lane** (through the server, which the coverage above doesn't measure):
  `papersToAccounts` (papers.test), `changeEmail` (change-email.test), `recordBrief` (brief.test), `viewPack` and
  `viewAgencyFile` (commands.test), `unrecorded` (procedure.test).
- **Used only by the screens** (the live suites reach them): `canChangeEmail`, `papersWhy`, `heldBy`, `setFooter`,
  `planMeaning`, `askedBrief`, `autoRoute`, `autoGov`, `nameItems`.

## The rest, by kind

Of the 1,094: 26 are refusals a command makes that no test provokes (`need(...)`), 60 are guards for a value that
isn't there (`if (!x) return`), 71 are wording variants (a sentence for a case, a plural), 6 belong to the retired
demo's stand-in documents, and the rest are branches of the rules. They gather in a few places:

- **The steps of the banks' side under refusals, returns, protests and unpaid drafts** (plan.ts 324 to 766): the
  presenter's, the issuing and the collecting bank's steps after a refusal, a return, a protest or a draft unpaid at
  maturity, in the order the rules allow.
- **Goods consigned to a bank, and the eBL at arrival** (plan.ts 876 to 950): the release by the bank, the eBL
  surrendered to a carrier not on Sila, the originals returned.
- **The checks on documents** (engine.ts `runChecks`, `originClaim`, `originCheck`, `exportCheck`, `blDraft`): an
  origin claimed without its proof, an export declaration against the invoice. Since 22 Oct the "flawed" turn plants a
  defect in the first version of each document its seller or carrier sends (the invoice's sums, code and Incoterms
  rule; the packing list's weight; the certificate of origin's country; a certificate run out, or for another batch;
  the transport document's consignee): each fails its check once, goes back to its sender, and is put right, in 33
  walks across every payment and carriage. It found three defects, fixed: two documents disagreeing on weight went
  back for ever when one was re-sent unchanged; a corrected certificate of analysis was still read with the first; and
  a certificate of analysis for another batch only flagged, where a health certificate for another batch goes back.
- **Corrections of a file's details and of documents** (actions.ts `correctDetails`, `submitDocument`).
- **The credit's details** (credit.ts `creditDetails`). Sila no longer sets the issued credit against the application
  (the owner, 1 November): the applicant reads it and asks for an amendment by sending it back.
- **The agencies' checks and paths** (agency.ts `paiChecks`, `pafnChecks`, `suggestPath`).
- **Verification** (review.ts, actions.ts `decideAlert`, `screened`, `registryConfirmed`, `giveKyb`): the findings a
  reviewer decides on.
- **eBL interop answered by another platform** (actions.ts `eblAnswered`, `surrenderAnswered`, `refusal`): every reason
  a platform can give for refusing a transfer (the live eBL suite answers some).

## The floor in CI (23 Oct)

CI now runs the core lane again with v8 coverage on the rules core (204 seconds here) and fails if any of the twelve
files falls under its floor (`server/scripts/coverage-floor.mjs`, the floor in `coverage-floor.json`: the measured run
less half a point). The core lane walks a fixed fifth of the generated walks and every turn once, without the screens'
checks: coverage on every walk with its screens checked ran about ten times slower, hours in CI. Its numbers on
23 Oct, statements / branches / functions in per cent:

| File | Core lane |
|---|---|
| actions.ts | 94.2 / 84.7 / 94.7 |
| plan.ts | 94.3 / 80.6 / 88.0 |
| policy.ts | 88.9 / 87.8 / 89.5 |
| bank.ts | 92.0 / 86.2 / 90.9 |
| procedure.ts | 89.5 / 88.4 / 83.9 |
| agency.ts | 92.3 / 75.9 / 92.6 |
| view.ts | 90.1 / 89.2 / 88.2 |
| engine.ts | 95.2 / 86.6 / 93.2 |
| parties.ts | 98.1 / 90.8 / 100.0 |
| credit.ts | 96.3 / 64.5 / 100.0 |
| originals.ts | 100.0 / 92.3 / 100.0 |
| review.ts | 92.5 / 78.2 / 89.2 |
| **All twelve** | **93.8 / 84.0 / 92.5** |

A rise is written down as the new floor (`coverage-floor.mjs <dir> --write`); a fall names the file and the measure.

## Next

1. Walk the eight steps above, each with the turn named.
2. Planted defects in the walks' documents: done for the checks above. An origin claimed duty-free without its proof
   and an export declaration against the invoice fail in their targeted tests (`rules.test.ts`, `checks.test.ts`).
3. The banks' side after a refusal, a return, a protest and an unpaid draft, in each order the rules allow: done on
   23 Oct, eleven new turns (`BANKS-AUDIT.md`, "Every order the rules allow, walked"), three defects fixed.
4. Then read the rest by function, and mark what can't be reached (for each, the reason) so the report shows only what
   is left to walk.
