# What has to be checked: the platform's mechanics

30 October 2026. Every mechanic a shipment runs on, what must hold for it, how it is checked today, and what isn't.
The platform only: the rules, the commands, the data between the screens and the server, and the screens a party works
in.

## 1. Where today's tests stop

| Layer | What it proves | What it can't see |
|---|---|---|
| Rules tests and walks (6,914; every configuration, every party's step at every step) | The order of steps, who is told what, who sees which document, notices and e-mails in both languages, planted defects caught and cleared, nothing left after a cancel or delete | The rendered window; a control missing where a person looks; a design the tests were written to; real documents |
| Browser suites (22 in CI, 7 more outside it) | Sign-in, clicks, uploads, links, signing, one path per suite | Values typed clean, never read from a PDF; the reader is a stand-in; outcomes checked in the data, not in how the window reads |
| Crawl and layout check | No error or overflow on any page | Whether the page makes sense |

The owner's eight points of 29 October sit in these gaps: something left on another screen (1), an action missing
where a person looks (2), a design the tests were written to (3, 4), a form's columns nobody compared with the document
(5), a real PDF through the reader into a server limit (8).

## 2. The mechanics

Each line says what must hold, how it is checked today, and the check to add. **Walks** means the generated walks,
**Tests** targeted rules or server tests, **Browser** a browser suite.

### 2.1 Opening a file

| What must hold | Today | Check to add |
|---|---|---|
| The checklist is exactly what the rules give for the goods, mode, Incoterms rule, payment, transport document and post | Walks, every configuration | — |
| Each choice on the new-shipment form reaches the server as the walks send it | Browser, one path per suite | A table test: every option of every step of the form against the command it sends |
| Nothing is due before the file opens; nothing is asked of a party not on it | Walks | — |
| A file opened after shipment or after arrival asks for the shipping documents at once | Walks (`opened-arrived`) | — |

### 2.2 The order

| What must hold | Today | Check to add |
|---|---|---|
| The supplier answers the order before anything it sends; declining stops its asks | Walks, Tests (`owner-run-29oct`) | — |
| The importer corrects the Incoterms rule, payment, goods or value after the supplier accepted | The supplier is told; its acceptance stands | **Owner's decision**: whether a changed order goes back to the supplier to accept again |

### 2.3 A document, from upload to the file

The path: file → reader → form → signature → version → checks → who sees it → notices.

| What must hold | Today | Check to add |
|---|---|---|
| Each document type's form asks what that document states, and nothing else | Point 5 found the invoice carrying the packing list's columns | Each of the library's types: its form compared with a real specimen of the document, field by field |
| Every limit and format on a form equals the server's | Shared since point 8 for the line fields | A test over every form field of every type against the server's schema (length, format, required) |
| The reader fills only what the document states, marks what it is unsure of, and never fills a value the form then refuses | Tests on fixtures; the OCR compared once on real documents | A corpus of real documents per type (digital, scanned, photographed, English and Arabic), each with its expected fields, read every release, with an accuracy table |
| A new version replaces the old in every check, for every party | Walks (`flawed`, `resent`) | — |
| A return or a correction works for every type and every sender: supplier, forwarder, line, agent, bank, importer, broker | Walks for the supplier's and the carrier's; Tests for the rest | Walk turns returning the importer's own document, the broker's, and the bank's |
| Request a document: the asked party sends it, the asker sees it, either withdraws, a closed file refuses it | Tests (`choices`) | A walk turn: asked, sent, withdrawn; and on a cancelled file |

### 2.4 The checks on documents

27 checks, and the five proofs of a preferential origin claim. The walks plant a defect for 12 checks and see each
fail, go back to its sender and clear on the correction, with every party's screens checked at each step: `math`,
`hs`, `terms`, `weights`, `certificate-goods`, `analysis-batches`, `validity`, `origin`, `consignee` (the flawed turn),
`declared`, `credit`, `transfer` (their own turns).

| What must hold | Today | Check to add |
|---|---|---|
| Each check fails on its defect, says what differs and who corrects it, and clears on the correction | The 12 above in the walks; the other 15 in targeted tests only (`measures` is raised by the ban turns, not asserted) | Walk turns planting the other 15: `duplicate` (an invoice used on another file), `export` (the export declaration's value against the invoice), `references` (an air waybill's or a container's check digit), `issuer` (a sender whose verification was refused), `licence` (the import licence running out before arrival), `invoice-maker`, `shelf-life`, `inspection-report`, `gmark`, `type-approval` (models not covered), `vehicle-age`, `entry` (live animals at a post without a veterinary quarantine), `measures`, `conditions`, `transfer-balance` |
| A preferential origin claim fails when one of its proofs does | Targeted tests | A walk turn for each proof: the certificate's form (`form`), where it was issued (`issued`), the producer (`producer`, `maker`), goods out of a free zone (`zone`) |
| A check never fails on a correct file | Walks (every configuration ends clean) | — |

### 2.5 Who may act

174 commands, each with its rule in `policy.ts`.

| What must hold | Today | Check to add |
|---|---|---|
| Every command refuses whoever may not send it, with a reason the person can act on | Tests; 26 refusals no test provokes (23 Oct count) | A test provoking each refusal |
| Every command that changes a live file runs inside a walk | 155 of 174 | Walk turns for: `recordBankRelease` (a bank not on Sila), `takeBack` (documents handed to another company, taken back), `dropInvoice` (a second invoice removed), `withdrawAsk`, `appointBrokerByEmail`, `changeEmail` (a link party's address corrected mid-file), `closeAccount`, `closeCompany` and `deleteAccountOf` (a party leaving mid-file), `setBackstop` and `setPostConfig` (a post's settings changed with files open), `recheckFiles` |
| `resolveReview` has no use on the platform (the retired demo's) | — | Remove it |

### 2.6 Who sees what

| What must hold | Today | Check to add |
|---|---|---|
| Each party sees only its documents and the ones released to it; a link sees its own file only | Walks (leaks at every step), Tests (isolation, projection) | — |
| The page shows what the server's view gives that person, after every act | Browser for a few acts | Covered by 2.7's check |

### 2.7 The step each party is told, and its control on the screen

| What must hold | Today | Check to add |
|---|---|---|
| Every party always has a step or is told whom it waits on, consistent with the checklist | Walks | — |
| The step's action is on the window, where the step says, and does what it says | Not checked: the walks read the step, not the window | For states sampled from the walks, render each party's window, find the step's control and press it; the state moves as the walks say |
| Steps no walk shows (six on 23 Oct) | Listed in `COVERAGE.md` | Walk them, or remove the unreachable ones |

### 2.8 Notices and e-mails

| What must hold | Today | Check to add |
|---|---|---|
| Every message in the catalogue, in both languages, to the right party, once | Walks, Tests (`mail-once`, catalogue) | — |
| Each notice and e-mail link opens the right window for its reader, and the notice clears when its matter is done | Walks check the links' targets exist | A check that each notice is cleared or still true at the walk's end |
| Nothing stays open after a cancel, delete, decline or withdrawal | Walks (since 30 Oct) | — |

### 2.9 Time

Due dates, reminders, overdue, the credit's expiry and presentation period, a draft's maturity, a post's notice
period, the daily e-mail.

| What must hold | Today | Check to add |
|---|---|---|
| Each act that falls due fires on its day, once, and stops when the matter is done | Walks with dates; Tests (`days`, `remind-day`, `mail-once`) | A clock run: a file's whole life with the clock moved day by day through the server's daily jobs; everything that fires, once, on its day, and nothing after the file is done |

### 2.10 Figures

Invoice sums, an invoice in another currency than the file, the Bank of Russia's rate, the CIF value (freight
and insurance), duty per line, exemptions, the credit's tolerance, partial drawings, deposit and balance, the
collection's amount, the maturity date.

| What must hold | Today | Check to add |
|---|---|---|
| Every figure on the declaration sheet and in the WCO dataset equals the documents | Tests (`customs-value`, `sheet-rows`), Walks (WCO dataset) | Twenty files calculated by hand, compared figure by figure with the sheet and the dataset |

### 2.11 The banks

| What must hold | Today | Check to add |
|---|---|---|
| Credits and collections, every act in every order UCP 600 and URC 522 allow | Walks (`BANKS-AUDIT.md`) | — |
| A bank not on Sila: the importer records its release | Tests, Browser (3-desks) | A walk turn (2.5) |

### 2.12 Title and originals

| What must hold | Today | Check to add |
|---|---|---|
| Paper originals, eBL, telex release, sea waybill, shipping guarantee | Walks, Browser | — |
| Every reason another eBL platform gives for refusing a transfer | Some in the live eBL suite | The rest in a test |

### 2.13 Correcting the file after it opens

| What must hold | Today | Check to add |
|---|---|---|
| Each field corrected at each stage re-asks, re-checks and tells only what changed | Walks (`corrects-*`) for the main fields | The table of every field by stage: before the order is accepted, after documents are in, after the bank issued the credit, after the declaration is prepared |

### 2.14 Parties changing

| What must hold | Today | Check to add |
|---|---|---|
| Named wrongly, replaced, declining, leaving, suspended, removed: their links stop and their items pass on or wait | Walks | A company closing its account mid-file (2.5) |

### 2.15 Several of a kind

| What must hold | Today | Check to add |
|---|---|---|
| Several invoices, several suppliers, one credit over several files, a shared container | Walks, each on its own | The pairs together: several suppliers under a collection; a shared container under a credit; two invoices in two currencies |

### 2.16 The screen and the server

| What must hold | Today | Check to add |
|---|---|---|
| An act the server refuses (another party acted first, a rule the screen didn't foresee) is undone on the page with the reason | Not checked | A browser check: two parties on one file, the second acts on a stale window |
| Two acts at once on one file: the server retries, then says to try again | Tests (`commands`) | The page shows that message |
| A second party's window follows the first's act without reloading | Browser for one act (live.cjs) | — |

### 2.17 Accounts and companies

| What must hold | Today | Check to add |
|---|---|---|
| Register, papers, verification, people and roles, the broker's licence, appointments, API keys, deletion, e-mail change | Tests, Browser | Deletion and e-mail change while files are live (2.5) |

### 2.18 The library

| What must hold | Today | Check to add |
|---|---|---|
| What the library says a tariff line needs equals what the checklist asks for that line | Tests (`library`) for the content | For every line with requirements: the library's list against the checklist the rules build |

## 3. Runs with real PDFs, every party on its own screens

Each run prints real PDFs for its companies, sends each planted defect, and then sends its correction. Every window is
saved, in English on a laptop and in Arabic on a phone, and reviewed against §4.

| # | Run | Covers |
|---|---|---|
| 1 | Routers by air, open account, CPT | Air waybill pieces wrong then right; the FSB's encryption notification; the handling agent's delivery order; a requested document |
| 2 | LED lamps by sea, credit amended before shipment, CIF | Credit short, amendment asked and accepted; container check digit wrong then right; the bank's request for payment |
| 3 | Basmati rice by sea, collection against acceptance, CFR | Phytosanitary certificate and Rosselkhoznadzor's control; invoice total, health certificate's batch and bill of lading's weight wrong, then right; the draft accepted with its maturity |
| 4 | Credit refused at the bank, FOB, the importer's forwarder | Discrepancies waived, then refused and corrected, presented again |
| 5 | eBL by sea, open account | Endorsed, surrendered, amended, switched to paper |
| 6 | Shared container, two suppliers, deposit and balance | House bill; a second supplier's invoice; the balance against a copy of the bill |
| 7 | Frozen meat by road through Verkhny Lars, DAP | A veterinary certificate wanting twice, Rosselkhoznadzor's permit, CMR |
| 8 | Collection against payment, financed, goods consigned to the bank | Trust receipt; the bank's release for the goods |
| 9 | The brokerage opens the file for a new client | Client invited, registers, signs; a forwarder in Russia arranges the clearance |
| 10 | Opened after arrival, originals not in | Shipping guarantee; telex release on a second file |
| 11 | Every exit | Order declined, broker declines, appointment withdrawn, cancelled at three stages, deleted; every home checked after |
| 12 | Russian throughout | Importer and broker in Russian on phones; Russian PDFs |
| 13 | Documents as people send them | Scans, photos, a 40-line invoice, a password-protected PDF, an image, the wrong document on a row |
| 14 | Goods outside a sale | Samples; an exemption from the conformity document; goods returned after repair |

Runs 1 to 3 are written. A run passes when the file reaches its declaration (and the bank's part ends), each defect is
flagged on the right documents for the right parties and cleared by its correction, the reader's fields match the
PDF, and no window fails §4.

## 4. How each window is reviewed

1. It leads with where things stand and the one thing to do now.
2. Every action a person would look for is there, where they would look.
3. A status shows once; finished work is one line; no row repeats its heading.
4. The words are the trade's own, in English and Arabic, and match the documents.
5. Every figure, date and party is right against the PDFs and the file.
6. The party sees only what it should, and nothing it is owed is missing.
7. On a phone in Arabic nothing is clipped or overlapping, numbers read left to right, and every dialog is usable.
8. Every button does what it says; every link lands where it says.
9. Empty, waiting and error states are said plainly.
10. Nothing decorative; badges only for real status.

A window failing one goes on the run's defect list for the owner. Clear bugs are fixed; design choices wait for the
owner.

## 5. The checks to build, in order

1. Walk turns for the 15 checks and the five origin proofs not yet planted (2.4), and the 12 commands outside the walks (2.5).
2. The step's control on the window, pressed, for states sampled from the walks (2.7).
3. A refused act and a stale window on the page (2.16).
4. Every form field against the server's schema; each type's form against a real specimen (2.3).
5. The clock run (2.9).
6. Twenty files calculated by hand against the sheet and the WCO dataset (2.10).
7. The reader's corpus with its accuracy table (2.3).
8. The pairs (2.15), the corrections by field and stage (2.13), the library against the checklist (2.18).
9. Runs 4 to 14 (§3).

## 6. For the owner

1. A changed order after the supplier accepted it: goes back to the supplier to accept again, or stands with a notice (2.2).
2. `resolveReview`, the retired demo's, to be removed (2.5).
