# Sila Russia: where it stands and what comes next

29 November 2026. For the team taking the Russian platform forward. What runs, how well it reads and checks a
shipment's documents, how to run everything, and the next steps in order, with what each needs.

## 1. Where it stands

### What runs where

Brought up to date with every deploy (CLAUDE.md, Working rules). As of 18 December 2026:

| What | Where | State |
|---|---|---|
| The sandbox: the app (API, reader, e-mail, PDFs, evidence ledger) and its screens, one Docker service | Render, web service `sila-ru` (https://sila-ru.onrender.com), Frankfurt, from branch `claude/happy-euler-oet404` | Commit `e48324e0`, deployed 22 December on the owner's word after CI's release run passed on it (run 50943144739): the owner's answers of 21 December (fixes F1–F5). The declaration sheet asks whoever prepares it for box 29 and the preliminary information's number and the lead waits on it; a broker running a client's file names the line, has each document as it comes in, signs and marks the release; the product is chosen from the tariff at setup with its certificates (ОТТС/СБКТС) and a duty or VAT exemption recorded on the file; notices in Sila for everything, e-mail only for the invitation, a return for correction, ready to declare, filing and release, the bank's decision, a deadline close or overdue and the supplier's documents as a daily digest; one DO e-mail, and for a paper bill the DO waits for the original or a guarantee; the 30-day rule warned at filing too; a rail file offers only its own mode's transport document and asks the railway for the carriage; each holder sends the originals it holds; the desk's counts agree in Russian. Before it, `be3c33dd`, deployed 18 December after CI's release run passed on it (run 50281521489): a broker running a file for a client not on Sila sees the advance-payment card, the financing cards, the credit request and the financing dialog the rules already let it act on; the message list names whoever books the carriage for the direct-delivery request. Before it, `59d36049` (18 December, before the release run, the owner: "deploy as is"): the owner's answers of 18 December. A broker running a file for a client not on Sila takes any payment, a letter of credit or a collection too (the bank's acts recorded with the bank's reference; an eBL still needs the client on Sila); the broker names the next supplier when one declines; the goods step's legal notes open under «Подробнее»; the agent's button reads «Принять сдачу»; a document whose Russian name is itself «документы…» isn't wrapped in «документ «…»»; the documents of direct delivery are optional, asked of whoever booked the carriage, and any party holding them adds them. Before it, `c559e868` (17 December): what the goods are is said once, at the opening's goods step. A sandbox (`SANDBOX=on`): test companies only, e-mail to the testers' addresses only. `/api/health` names the commit it runs |
| The database | Neon, its own database for the sandbox | Migrations run on the app's start |
| Sign-in | Keycloak (`infra/keycloak`), Render web service `sila-ru-signin` (https://sila-ru-signin.onrender.com), free plan, Frankfurt, from branch `claude/happy-euler-oet404`; its tables in the schema `keycloak` of the sandbox's database | Deployed 18 December for the readiness audit (finding RA-09: without it nobody could register, join a team, be invited from a link or reset a password). `PASSWORD_SIGNIN` is off; the accounts `user` and `broker` moved into it with the same passwords. The same day the app was redeployed on `be3c33dd` twice with only settings changed: e-mail through the Gmail API (`MAIL_TRANSPORT=gmail`, for the audit only: back to `log` when it ends), then sign-in through Keycloak |
| The deploy branch | `sila-ru` on GitHub: the checked head the sandbox should run, moved only by fast-forward once `scripts/check.sh` passed on it (`docs/build/CONSOLIDATION.md`) | The Render service still builds from `claude/happy-euler-oet404` until the owner says to repoint it |
| Deploys | `scripts/deploy.mjs`, by hand, on the owner's word | Render's auto-deploy on the branch is off (audit SR-04, 15 December): a push deploys nothing |
| CI's quick checks | GitHub Actions, on a push to `main` and on a pull request | Types, the guards, the core lane with a fifth of the walks, the database lane. A push of the working branch starts none: `scripts/check.sh` runs before each commit |
| CI's release run (every walk, the live suites, the contracts) | GitHub Actions, run by hand | Last passed on 22 December (run 50943144739, `e48324e0`) |
| The weekly A–Z scenario and the nightly load run | GitHub Actions, on a schedule from `main` | Paused while the audit's fixes land (14 December); back on once `main` moves |

### What it knows

- **Tariff and payments:** the ТН ВЭД ЕАЭС and the ЕТТ ЕАЭС (ad valorem, specific and combined duties), tariff
  preferences (Решение Совета ЕЭК № 8 of 2017 as amended), anti-dumping measures of the EAEU register, VAT 22% and the
  reduced 10% for medical goods (Постановление № 688), excise and the vehicles' recycling fee, customs fees.
- **Requirements:** the checklist of an import into Russia by goods, mode, Incoterms rule and payment: conformity
  (technical regulations' lists), veterinary and phytosanitary control, state registration, permits, labelling
  («Честный знак»), origin certificates where a preference is claimed; the declaration (ДТ) with its boxes; transit.
- **Law library:** the EAEU Customs Code, the Commission's and Council's decisions, Russia's federal laws and
  Government decrees, read from the official sources (pravo.gov.ru, docs.eaeunion.org) and cited by every rule.
- **Customs posts:** from the official classifier (КТО).

### How it performs

Tests: 2,603 in the core lane (types, lint, the guards, the rules core, the walks' sample), one per fact: a fact
function has one test, the walks check the order of the steps and who acts, and the reader has one gate on its
simulated documents beside its measured ones. `bash scripts/check.sh` runs only the lane a change touches: the reader's
in about half a minute, the core's in about three.

The reader, measured field by field against what each document states (`infra/ocr/README.md`). A field is right, left
blank, wrong but marked for the sender to check, or wrong and filled as sure, the one that must not happen.

**37 documents laid out as their official forms** (EAEU certificates and declarations of conformity, state
registration certificates, veterinary and phytosanitary certificates, СТ-1 and Chinese certificates of origin, CMR,
SMGS, bills of lading, air waybills, Chinese invoices and packing lists, a spreadsheet invoice, contracts, transit
declarations; 257 fields), in every format a sender uploads:

| Format | Fields right | Wrong as sure |
|---|---|---|
| PDF with its own text | 100% | none |
| Scan, 200 dpi JPEG | 80.9% | none |
| A scanner's PDF | 86.4% | none |
| Colour scan | 86.0% | none |
| 300 dpi PNG | 87.2% | none |
| Fax (1-bit TIFF) | 80.9% | none |
| Multi-page TIFF | 87.2% | none |
| Phone photo (JPEG / WebP / with EXIF orientation) | 70.8% / 65.4% / 64.2% | none |
| A page fed in sideways / upside down | 83.7% / 79.8% | none |

The reader is fixed rules over the text (a PDF's own, or Sila's OCR: Tesseract's Russian and English models, inside
the app); no generative model fills a field. What it isn't sure of goes to the sender to check.

## 2. How to run things

```
bash scripts/check.sh                       # before every commit: types, lint, guards, the server's core tests
bash scripts/check.sh --db                  # with the database tests (Postgres and Keycloak running)
cd server
npm run reader-forms-ru -- <dir>            # the 37 documents as their forms print them, with what each states
npm run reader-formats -- <dir> <out>       # each made into every upload format (scans, fax, TIFF, photos, turned)
npm run reader-samples-ru -- <dir>          # 28 more Russian documents, three ways each
READER_OCR=local npm run reader-eval -- <dir>   # read a labelled directory, field by field, with a report
npx vitest run test/reader*.test.ts         # the reader's tests (the forms' text is a fixture: every field checked)
```

## 3. Next steps, in order

1. **Simulated runs instead of real documents: built and run.** Every walk's documents are drawn as their senders'
   papers, read by the real reader in PDF, scan and photo, and laid over the senders' forms, while every party works
   the file through every turn. What they found is fixed at the root and tested. Next: the walks state more of the
   delivery order and the freight invoice (containers, free time, charges) so their papers carry it. Section 4.
2. **CI's release run on the latest commit** (about 30 minutes of Actions time): every walk, the browser suites and the
   contracts. Nothing goes to a live server that hasn't passed it.
3. **A live Russian test environment**, test data only: the server with the reader and OCR, sign-in (Keycloak), its own
   database (never a database another platform uses), e-mail. Then a full file can be run by every party, uploads read.
   Needs the owner's OK for the hosting and the database.
4. **Russian hosting before any real company's data.** Federal Law 152-ФЗ art. 18(5): Russian citizens' personal data
   are stored in Russia. With it: a Russian legal entity, Russian counsel on sanctions, qualified electronic signatures
   (КЭП, Federal Law 63-ФЗ) beside Sila's own signing, and the duties customs and banks set for their vendors (Federal
   Law 187-ФЗ on the security of critical information infrastructure).
5. **The reader's gaps:** photos lose a form's small labels to blur (full perspective correction next); iPhone HEIC
   photos are not taken at upload.
6. **Checks against official registers**, each a fixed rule on a code: a certificate's or declaration's registration in
   the register of the accreditation service (number, term, applicant, status), a company's ИНН and ОГРН in the tax
   service's register, a certification body's accreditation, a veterinary certificate in Rosselkhoznadzor's systems, a
   declaration's status with customs. Some need an access agreement; each is listed with its source before it is built.
7. **What Russia already mandates, joined rather than replaced:** electronic transport documents (ГИС ЭПД, Federal Law
   140-ФЗ) through an accredited operator, read instead of scans; sign-in through ЕСИА (the demo's button is not
   connected yet); the declaration sheet exported to the declarants' software (Альта-ГТД, Контур.Декларант) instead of
   copied by hand.
8. **The open reviews:** every screen of every configuration walked; the procedure checked against Russian practice
   step by step; each check's legal sentence; who may declare; the Russian routes in the demo; the law library's gaps by
   import step.
9. **The QA round's open cards (201 cards, 7 December 2026).** Done in code: all but these.
   - *Waiting on hosting* (step 4): AR-08, AR-10, AR-11, PP-04, PP-10, SEC-13.
   - *Waiting on Russia:* RD-10 and RF-06 (the sites that answer only from Russia: the regulation watcher's Russian
     sources need a gateway there); RF-07 (the broker's own ЕГРЮЛ entry needs the Russian legal entity, step 4).
   - *RL-04, customs transit, and partial shipments: parked by the owner (7 December 2026).* Today Sila asks for the
     transit declaration on a rail or inland road import (catalog M-TRANSIT, M-TRANSIT-ROAD, ТК ЕАЭС ст. 142–145) and opens
     no transit file of its own. The team's customs specialist is listing the acts transit rests on, and will write up
     partial shipments the same way; named so far: Решение Коллегии ЕЭК от 13.12.2017 № 170 (completing and ending
     transit, extending its term, changing the place of delivery, cargo operations, accidents), Решение Коллегии ЕЭК от
     30.05.2023 № 73 (the transit declaration's form and how it is filled in; its electronic structure, Решение № 74),
     Приказ Минфина России от 30.08.2016 № 144н (ЕАИС for electronic transit declarations). Each is read from its
     official text (docs.eaeunion.org, pravo.gov.ru) into the library before a rule cites it; the transit work resumes
     from her list.
   - *The customs specialist's review of the road transit documents (14 December 2026): four cards, built with the
     transit work above.* Done at once: the transit declaration's note names any state outside the Union, Georgia only
     as an example (catalog M-TRANSIT-UNION; ТК ЕАЭС гл. 43, ст. 302–304).
     - **TR-01, the carrier's documents for a road transit (done, 14 December).** A file cleared at an inland post
       (Львовский, Минеральные Воды: goods under customs transit from the border) asks for the vehicle's registration
       documents (СТС) with the driver's name and how the vehicle is held (own, leased, under a power of attorney); at a
       border post they stay optional. The TIR approval row names the approval certificate for carriage under customs
       seals (ТК ЕАЭС ст. 143 п.1 пп.4, ст. 341, 364) and an oversized vehicle's permit. The contract of carriage and the
       forwarding contract are optional rows on any road file (ГК РФ ст. 785, 801; КДПГ ст. 4). The driver's passport is
       not taken: only the name, as the transit declaration needs it. Open: the vehicle's lease as its own row (today
       the answer "leased" only), and the oversized-vehicle permit cited from its own act.
     - **TR-02, successive carriers and the chain of intermediaries (done, 14 December).** «Перецепка в пути» on a road file (the checklist's carriage question) asks for the contracts of carriage along the chain,
       the power of attorney to hand over and receive the goods, and the onward vehicle's documents (ТК ЕАЭС ст. 150 п.1
       пп.3; КДПГ ст. 34–35). Each contract names who ordered the carriage and who carries it; the check «Цепочка
       перевозчиков непрерывна» joins them from the customer to the carrier that delivers, each carrier the next contract's
       customer, and names the gap when one is missing (`road.ts` carrierChain/chainCheck).
     - **TR-03, equipment in parts or disassembled (done, 14 December).** The checklist asks whether the goods are one
       machine in parts in one consignment or in several. Either way the file asks for the specification of the
       components (the exporter's); in several consignments also the classification decision for goods in disassembled
       form (the item's code and term) and the notification of planned supplies (289-ФЗ ст. 16, 103, 392; ОПИ 2а). The
       check «Компоненты ввозятся по решению о классификации» warns when the code is not on the list of ст. 392 ч.3, and fails when the lines'
       codes differ from the decision's, the decision ends before arrival, or the specification or the notification
       names another decision (`road.ts` partsCheck). Open: linking the consignments of one machine across files, and
       the preliminary classification decision as an alternative.
     - **TR-04, several invoices in one carriage (done, 14 December).** With two or more invoices the goods card shows
       the summary specification drawn from the confirmed invoice lines (invoice number and date, description, code,
       quantity, packages, gross weight, value, currency, totals per currency) and saves it as a table (CSV)
       (`summary-spec.ts`). Open: its electronic form under Решения Коллегии ЕЭК № 73 and № 74 and Приказ Минфина № 144н,
       once those acts are read into the library (№ 73's page was not found on docs.eaeunion.org).
   - *CF-06, the electronic bill of lading:* eBLs issued in Sila are on, as Sila's own record of the bill between the
     file's parties (`EBL=on`, the owner, 7 December 2026); it is not a Russian electronic bill and the file never says
     so. Its standing under Russian law (КТМ ст. 117, ГИС ЭПД, the tax service's format), the ledger and other platforms'
     eBLs come later: `docs/architecture/EBL-RUSSIA.md`, an operator admitted to ГИС ЭПД and an enhanced-signature check,
     both owner decisions.
   - *Set aside with its feature:* the eBL interop stage of the A-Z run (5b-platforms).
   - *Done since: sanctions screening on Russia's lists (QA RC-10, the owner, 7 December 2026).* Every company is
     screened against Rosfinmonitoring's list of organisations and persons involved in extremist activity or terrorism
     (115-ФЗ ст. 6 п. 2.1, read from fedsfm.ru, whose certificate is the Russian Trusted CA's, trusted for that request
     only), the UN Security Council's consolidated list Russia applies (115-ФЗ ст. 7.5 п. 6) and the two lists of
     Government Resolution № 851 (Указ № 252's special economic measures, as amended by №№ 1742, 1997, 969 and 1545, kept in
     `server/src/screening/pp851.ts`; the watcher's sources `gov-851` and `gov-851-lists` find the next amendment). A
     Cyrillic name is matched with its Latin spelling (ICAO 9303); a match is a flag for the reviewer with what the list
     says of the one it names (date and place of birth, ИНН, ОГРН, the act), never a hold. Not built: the interdepartmental
     commission's freezing decisions (115-ФЗ ст. 7.4), which Rosfinmonitoring sends only to reporting organisations
     through their personal account, and matching by ИНН; CI's live `screening` suite is rebuilt on Russia's lists with the
     release run.
   - *Done since:* the DPRK's arms and related materiel (Decree 665, п. 1 «б», as Decree 729, п. 1 пп. 1, extends it to
     all arms) are barred by their codes (group 93, 8710, 8906 10), said on the file, never held; combat aircraft and the
     export-control lists' items, which have no code of their own, are customs' to decide (QA RC-04).

## 4. Simulated runs

No real documents are available, so every walk's documents are drawn as their senders' papers, read by Sila's own
reader and laid over the senders' forms. Built and run on 29 November; what it found is fixed at the root. The reader's
gate keeps 255 of the documents, a few of every type, format and layout, as the text read off them with what each
states (`server/test/reader-simulated.test.ts`): a change may read more fields right and fewer wrong as sure, never the
other way, and a fix is kept with `npx tsx server/scripts/sim/corpus.ts --rescore`. No test is written per finding.

**What a run is.** The walks (`server/test/journeys.test.ts`, and its parts by turn, deal, regulation and pair) open
every configuration: each mode (sea with a paper bill, a sea waybill or an eBL; air; road; rail), each way of paying
(open account, advance, documents against payment or acceptance, a credit), each Incoterms rule, each party that books
the carriage, the regulated goods, and each turn a file can take (a document late, wrong and corrected, refused, a
discrepancy, an amendment). Every party acts at every step. With `SIM_DOCS` set, each document a walk's sender sends is
also:

1. drawn as its paper from what the sender states and the file's parties (`server/scripts/sim/docs.ts`): a Chinese
   supplier's invoice or a bilingual one, the packing list, the contract in Russian, a carrier's bill of lading or sea
   waybill, IATA's air waybill, the CMR and the СМГС note in Russian, the EAEU's certificates and declarations, the
   certificates of origin (СТ-1 or an agreement's form), veterinary and phytosanitary certificates, the insurance
   certificate, the credit as its MT700, the transfer as its MT103, and any other paper;
2. printed to PDF; one in six made a 200 dpi scan with specks and a tilt, one in six a phone's photo, shaded and skewed
   (`server/scripts/sim/service.ts`);
3. read by `readWithRules` with Sila's own OCR and the tariff loaded, as the server reads an upload;
4. laid over the sender's form as the upload form lays it (`prefill` at 0.9, then `withReading`), and each field scored
   against what the sender stated (`server/scripts/sim/score.ts`): read right, marked for the sender to check, wrong as
   sure, or left blank. The walk then sends what its sender states, so every check and every party's screen runs as it
   always does.

**How to run it.**

```
cd server
npm run sim-docs -- 8099 <dir>                       # the document service; keeps every file and what it states
SIM_DOCS=http://localhost:8099/doc SIM_OUT=<sim.jsonl> SILA_WALKS=quick PROBLEMS_OUT=<problems.txt> \
  npx vitest run --pool=forks --maxWorkers=3 test/journeys.test.ts test/journeys-turns-1.test.ts …
npm run sim-report -- <sim.jsonl> <problems.txt>     # per type and format; every field read wrong as sure
npm run sim-reread -- <dir> <out.jsonl> [<filter>]   # the kept documents read again by the reader as it is now
npm run sim-read -- INV <file>                       # one document, each field with how sure the reader is
```

A fix to the reader is checked on every document it touches with `sim-reread`, without running the walks again, and on
the gate's documents by `bash scripts/check.sh`, which runs the reader's lane for a change to the reader.

**The run of 29 November.** 317 walks with `SILA_WALKS=quick` (every mode, every way of paying, the regulated goods,
the turns), every party acting at every step: all passed, and none reported a problem. They sent 2,287 documents of 29
types (1,530 PDFs, 379 scans, 378 photos). The documents were then read again by the reader as fixed (`sim-reread`,
1,507 distinct files; walks with the same name share their files):

| | Fields | Read right | Marked to check | Wrong as sure | Blank |
|---|---:|---:|---:|---:|---:|
| At the walks (the reader before these fixes) | 14,928 | 63.6% | 20.7% | 334 (2.2%) | 13.5% |
| Read again after them: PDF | 6,749 | 86.8% | 10.6% | 0 | 2.5% |
| Scan | 1,646 | 67.9% | 26.0% | 1 | 6.0% |
| Phone photo | 1,571 | 43.8% | 37.7% | 4 | 18.2% |
| All | 9,966 | 76.9% | 17.4% | 5 (0.05%) | 5.6% |

The five left: on photos, a batch's "B" read as "8", a net weight of 100 read as 10,000, marks read short; on a scan,
a consignee's "JSC" read as "5С." (the form matches the company by its name; the re-read compares the print); and a
walk's place stated by its role ("Origin", now printed as the real place). CI's release run on the fixes passed.

**What it found and what was fixed, each at the root, each with its test:**

- **A whole goods line dropped.** The reader marked figures a page doesn't show with an ellipsis, and dropped any line
  holding one; a description the seller printed clipped, as the tariff clips it ("…ПРИМЕЧАНИИ…"), lost its line and
  every line after it moved up one. The mark is now a character no document prints.
- **Batch and dates inside the description.** "BATCH: B-1", "PRODUCTION DATE: …", "Годен до: …" printed under a
  description are read into their own fields; so are the dates a batch's cell gives after it ("B-1 / EXP 01.10.2027",
  "LOT 7781 MFG 08.09.2026").
- **A narrow bilingual table lost three columns.** Headings a few points apart ("Price /", "Amount /", "Packages") were
  joined into one cell. Each part that names a column is now a heading of its own, and a heading or label whose
  translation is on the line under it ("Price /" over "Цена", "Invoice No. /" over "Инвойс №") names its column.
- **10,100 kg read as sure for 100.** A scan's unread "CTNS" heading left the cartons' "10" under N.W. beside "100.00",
  and the two were read as one number. Two figures apart under one heading are never one number: the one under the
  heading is kept, for the sender to check. A Russian figure whose thousands the OCR splits ("12" "876") stays one.
- **A box's label taken for its value.** A CMR's "Consignee (name, address," over "country)" gave "country)" as the
  consignee; an СМГС box heading whose translation a photo lost after its slash was taken for the consignee.
- **A credit printed with its tags in a column** ("20  Documentary Credit Number  LC-3"), as banks' portals print an
  MT700, wasn't read as SWIFT: the amount read as 39 from tag 39A, the documents ran into field 48, the tolerance and
  presentation period were blank, "available with" was cut at its comma. It is now read field by field, its dates as
  printed, its issuer the message's sender (never its title).
- **SWIFT fields off a photo read as sure.** "ис-2" for "LC-2", "ЗЕТТLЕ-2" for "SETTLE-2". Each field is now as sure as
  the OCR read its line, and a field with Cyrillic in it, which SWIFT's character set can't carry, goes to the sender.
- **Numbers, places and issuers.** A freight invoice's number under a bare "No. / Номер" wasn't read, and was taken for
  its issuer: a code is never a name. A speck (".") under "Port of loading" was read as the port, and, refused, the
  next label ("Port of discharge"): a place has a name, and the prose fallback never takes a label. An Incoterms place
  its box broke before its bracket ("DAP Pogranichny rail crossing" over "(Grodekovo)") keeps the bracket; the rules'
  edition still isn't part of it. A bill's title line ("FOR PORT-TO-PORT OR COMBINED TRANSPORT") was read as "signed
  for" its carrier; a stray quote mark beside "Issued by" as the issuer.
- **The buyer.** The buyer a supplier's invoice addresses after "TO:" at its head was never read; a buyer's tax numbers
  after its name ("…, INN 7714052367") are no part of it.
- **Last, from the re-read:** a credit's "beneficiary's certificate" wasn't among the documents read off it; a code
  the line set close after a description ("…, не 7118100000") was read into the description; a box label's explanation
  in brackets, or its tail with the bracket lost off a scan ("count"), was taken for the consignee; what an OCR leaves
  of "Available With ... By ..." was taken for the bank.
- **In the harness, not the product:** the credit printed its bank as its beneficiary, the walks' places printed as
  their role ("Origin", "Russia"), and an empty description was scored as wrong. Fixed in `test/sim-docs.ts` and
  `scripts/sim/score.ts`.

**What is left, for the next run:** photos still lose characters a person reads easily (a batch's "B" read as "8", an origin read into a
wrapped description), and are marked for the sender where the OCR says it is unsure; a column whose heading a scan
loses leaves its figures to the sender; the walks state only a delivery order's and a freight invoice's number and date, so
they are drawn as plain papers under their issuer's name (the walks could state their containers, free time and
charges, and the papers carry them); the contract's number and date are always marked for
checking, its title carrying them.

## 5. Each configuration under Russian law: the review of 29 November

21 configurations were opened and their checklists and requirements read against the law. They cover every mode (sea
by bill of lading, waybill and eBL, air, road, multimodal) and every payment (advance, open account, collection, letter
of credit, no commercial value). They also cover bulk, and the goods each control turns on: lamps, laptops, shoes,
beef, citrus, tea, wine, a car, medicines, steel under anti-dumping, curd under the embargo, apparel from Vietnam. The
85 picked walks were run with every party's steps written out (`JOURNEY_OUT=<dir> npx vitest run
test/journeys.test.ts`, in `server/`) and read as a broker would.

**What every import asks** (ТК ЕАЭС ст. 108):

- the contract and the commercial invoice, each line's origin on it standing as the declaration of origin;
- the packing list where the invoice doesn't carry the packages and weights;
- the transport document;
- the customs representative's authority;
- what the customs value needs: the freight under E and F terms (ст. 40);
- the goods' own documents: conformity, permits, registrations.

A certificate of origin is asked only where a measure turns on origin (ст. 29): a tariff preference, Russia's own rates
(ПП № 2240), an anti-dumping duty on the same goods from another country (Decision 49, п. 35), an anti-dumping rate that
names producers, or an invoice that doesn't state each line's origin. None of the 85 walks says anything of
another market: no legalisation, no chamber's attestation, no other country's customs system or terms.

**Fixed at the root, each held by a test:**

| Defect | Where it started | Fix |
|---|---|---|
| A Russian-named consignee or producer matched no company | the form's own Latin-only matcher | one matcher over every name and number (above) |
| By sea and air the broker was told the declaration "is approved and filed against the delivery order" (69 of 85 walks) | `plan.ts` ignored `HOME.declaration.againstOrder`, false in Russia | the sentence follows the setting: the declaration is filed without it (ст. 104, 114) |
| A car (8703) was asked a certificate of conformity beside its ОТТС | the Commission's ТР ТС 010/2011 list names vehicle codes, and the conformity marks took them whole | wheeled vehicles' conformity is the type approval (ТР ТС 018/2011; ТР ТС 010/2011 art. 1 p. 4 leaves them out): 560 lines, `lists.ts ROAD_VEHICLES`; a special vehicle (8705) keeps the certificate for its machinery |
| Wine and spirits were asked for nothing beyond the invoice | no requirement for alcohol | the importer's licence (171-ФЗ ст. 18) and the federal special marks applied for through ЕГАИС before import (ст. 12), for wine, vermouth and spirits, not for beer or cider |
| By air the airline's agent was asked for a delivery order | the sea's step carried over | none by air: the terminal releases the goods on customs' electronic release notice, against the air waybill and a power of attorney (Moscow Cargo's rules) |
| A Chinese supplier was asked for the packing list after its invoice, a second request | the list was asked only once an invoice lacked the weights | asked with the invoice; it comes off once the invoice carries each line's packages, weights and marks (ст. 108 п. 2) |
| A code a conformity list names "из" was marked as if every good under it were on the list (3,407 lines) | the marks took the list's codes whole | the list's rows by their products' names (`tariff.ts ListedRow`); the importer can answer that its goods aren't the row's products, recorded with who said it |
| Goods of Vietnam, Serbia, Iran, Mongolia and the UAE were estimated at the full rate, with no certificate asked | the duty knew only the developing-country preference | each agreement's decision on its rates and its list (`ru-tariff.json` "fta", `scripts/tariff/ru/fta.py`): the agreement's rate where it is below the ЕТТ's, the ЕТТ's where it comes to less (each decision's point 2), from the day it applies, the UAE's for each year; the system of preferences where it takes more off. The certificate on the agreement's form (EAV, СТ-3, СТ-2, EAM, EAE) or its declaration of origin, checked as form A is: form, issue, 12 months, direct consignment (`regulation/fta.ts`) |
| Goods of Tajikistan and Uzbekistan were estimated at the full rate | the CIS treaty wasn't applied | no duty (the treaty's art. 2; Uzbekistan's protocol), the СТ-1 or a declaration up to USD 5,000 asked and checked, and the seller's residence in a state party to the rules (5.1 а) |
| No file could be opened by rail, one of Russia's main routes from China | the platform had sea, air and road only | rail as a mode of its own (`docs/build/RAIL.md`): the rail crossings at Zabaikalsk, Pogranichny and Naushki and Moscow's stations inland (КТО codes), the СМГС consignment note (ст. 15, 22) asked from whoever books, no delivery order (ст. 26), the documents with the train, a station inland in customs transit with the note as its transit declaration (ТК ЕАЭС ст. 105, 143–146), the stations from UN/LOCODE's rail terminals, the Incoterms rules for any mode, its own words; walked through every payment and pair |
| The СМГС's text in the library had articles 10–60 empty, and the CIS rules of origin one provision for all | the segmenter took the contents' page lines for articles, missed letter-spaced headings, and couldn't open a section's points | contents lines dropped, «С т а т ь я» read, a section opens its points: both rebuilt, cited by article and point |
| Carpets' duty (5701–5705, per square metre) was read as per running metre | the tariff build dropped the ² set above the line | the build keeps it; a carpet invoiced in m² is estimated, one in running metres is left out and says why |
| Moldova's goods were estimated at the full rate | Russia's exceptions to the CIS treaty for them weren't held | ПП РФ от 31.07.2014 № 736 in the library as officially published, its six amendments read (its 0 % footnotes lapsed on 31 March 2021): no duty on Moldova's goods from 9 December 2012 (the CIS's register) but the ЕТТ's on the 19 headings of its list; СТ-1 asked as for the CIS; the official portal's acts amending it watched |
| What an agreement takes off only on a further document was said nowhere | the lists' notes and the decisions' conditions weren't read | Vietnam's sports footwear (EAV marked «Sporting footwear»), Serbia's named cheeses (СТ-2 naming the cheese in box 8), the UAE's refined bars (the authorised body's document on further processing) and the tariff quotas of Vietnam's, Iran's and Serbia's lists, with each year's volume from the Board's decisions: each offered to the importer as a document good to add, the estimate at the ЕТТ's until customs grants the 0 % |
| A rail note's stations and wagon were typed by the sender | the reader took its number and date only | the reader takes the stations of departure and destination and the container or the wagon, the wagon's number checked by its last digit; the demo has a file by rail (SF-26-0421, Chongqing to Zabaikalsk) |
| Deadlines in working days ran through the public holidays (QA CF-01) | the production calendar was empty: its acts weren't in the library | ТК РФ ст. 112 and the decrees moving the days off in 2026 (№ 1466) and 2027 (№ 1187), read from the official portal; `home.ts` CALENDAR holds both years; each next year's is added once its decree is published, each autumn |
| Bitumen, copper sulphate and air conditioners were said to be banned, while CFC-11 and R-22 passed with nothing asked (QA RG-02) | Decision 30's bans were marked by the codes they name whole, and its licences on the same goods not at all | every line the ozone and pollutant sections (1.1, 1.4) name, whole or in part; the wastes' sections (1.2, 2.3) only on lines the tariff names as waste, scrap or residue; said as a condition on the goods, never a bar on the code; the licence for sections 2.1–2.3 asked (`scripts/tariff/ru/ru_marks.py`) |
| A bar on the goods (the food embargo, prohibited goods, a body's ban) held the broker's approval | the devs' QA round made it a plain error | said to every party, never held (the owner, 6 December: «мы не блокируем никаких ввозов»); customs and the bodies decide |
| A declaration's registration number was refused for another office's code, a day before the approval or after the release (QA WL-02), and a departure or arrival date more than a year from today (DR-15) | the devs' QA round | only the number's form is checked: which office registered it and when is customs' record (the owner: «зачем нам эти решения брать на себя?»); the dates are the parties' own (the owner: «не наше дело») |
| A file couldn't be cancelled until the money paid abroad was accounted for (QA CF-09) | the devs' QA round | cancelling takes the file off the platform; what became of the money is recorded where the importer gives it |
| Sanctions screening ran against the UN, EU, US and UK lists | the platform screened what it could read | only Russia's own lists bear on an import into Russia (the owner, RC-10): Rosfinmonitoring's list, the UN's as Russia applies it and Resolution № 851's two lists; a match is a flag, never a hold |
| Wine from Italy, plywood from Germany, perfume, bulldozers from the US and Baltic chocolate were estimated at the ЕТТ's rates, and nothing asked of the same goods from China (QA CW-01, CW-02, RF-03) | Russia's own rates on goods of the unfriendly states (ПП РФ № 2240) weren't held | the decree in the library in its wording in force (11.11.2026, 18 amending acts) and its 353 rates read from the official portal into `regulation/national-rates.ts` (`scripts/tariff/ru/national.py`): goods of an origin a row names pay its rate in place of the ЕТТ's, an agreement's and the preferences'; goods of the list of any other origin pay the ЕТТ's on a certificate of origin under Decision 49 (O-COO-2240), or an agreement's or form A certificate with a declaration of origin (O-DOO-2240), the decree's rate owed without it (пп. 1.1, 1.2); the footnotes (sports weapons, dietary food, the name counting) said on the line |
| Bulldozers from China paid no anti-dumping duty, India's graphite electrodes neither, and German or Turkish aluminium foil asked no certificate of origin though China's is under a measure (QA RC-08, CA-05, DOP-05, CW-03) | the register held 3 of the EAEU's anti-dumping measures; the rule on goods like those a measure covers (Decision 49, п. 35 as restated by Council Decision № 3 of 2024) wasn't held | all 28 measures the Commission's register lists in force on 6 December 2026, each read from its decision and the decisions that amended, extended or suspended it (titanium dioxide's, from 3 October 2026 to 10 August 2027), in `regulation/antidumping.ts` and the library; goods on a measure's lines from a country it doesn't name ask a certificate of origin, a declaration of origin up to EUR 1,500, the highest rate owed without it (O-COO-AD, ТК ЕАЭС ст. 314 п. 6 пп. 2). Not held: the producers' price undertakings (their goods show the producer's rate), and the register is checked by hand: a new measure or extension is a code change until it is watched like the tariff |
| The Caspian ports and the crossings to Azerbaijan were missing, a truck from Turkey or Iran was refused at Verkhny Lars, one from Finland or Estonia taken at a crossing facing China, a train from Iran taken at Zabaikalsk, and a truck to a post inland was asked no transit declaration (QA CA-02, CW-05, RC-12, RL-01) | a crossing took only the neighbour it faces; the posts were a short list | the ports of Astrakhan, Olya and Makhachkala, the Yarag-Kazmalyar road and Derbent rail crossings, and the Lvovsky and Mineralnye Vody posts inland, from the КТО classifier (codes checked by `scripts/customs/kto.py`); a crossing takes its neighbour and the states whose road runs through it (`catalog.ts postTakes`: Turkey and Iran through Georgia and Azerbaijan, China's trains through Mongolia), and a multimodal file any (its road leg starts at a port abroad); a road file to a post inland is in customs transit and asked its transit declaration (M-TRANSIT-ROAD, ТК ЕАЭС ст. 105, 142, 144; a TIR carnet may stand for it) |
| Ukrainian goods on Government Decree 1716-83's list passed with nothing said; Japanese fish and the unfriendly states' goods under veterinary control too; Azerbaijan's, Georgia's and Turkmenistan's goods paid the full rate, and Uzbekistan's certificate was checked under the 2009 rules (QA RC-06, CA-06, RC-07, CW-04) | the decree, Rosselkhoznadzor's instructions and Russia's bilateral agreements weren't held; Uzbekistan's protocol keeps the 1993 rules | the decree's Annex 1 (168 codes, its 17 exceptions) bars a line whose origin or dispatch is Ukraine, or that moves through it (triggers `dispatched`, `through`: a road crossing's neighbour), said, never held; its rows naming the goods too (17, gravel among them) stand as a condition. Rosselkhoznadzor: Japan's fish and seafood from 16.10.2023 a bar (ФС-КС-7/24946), the unfriendly states' goods under veterinary control from 07.10.2026 a condition with its exceptions (ФС-РМ-7/19420; the states as Распоряжение № 430-р lists them), and every such good's establishment on the Union's register (Decision 317, п. 3.16) a condition. Azerbaijan (agreement of 1992, exemptions: white sugar, spirits, tobacco), Georgia (1994, the same exemptions, СТ-1 on the MFA's note, no declaration, no term) and Turkmenistan (1992) at no duty; Uzbekistan and Turkmenistan on the 1993 rules (no twelve-month term, no direct-transport proof). Watched: the FCS's CIS and Georgia pages, the decree's amending acts, Rosselkhoznadzor's Japan page. Not held: Turkmenistan's yearly exemptions (customs applies them), Rosselkhoznadzor's disease-by-disease restrictions (watched, not modelled) |
| Gold, diamonds, radio and weapons were asked a licence they don't need; washers, lamps and toys a declaration of conformity besides the certificate; ordinary trousers and shoes the children's and firefighters' documents; beef no word of its establishment or of Mercury (QA RG-03, RG-04, RG-05, RG-07, RG-09) | Decision 30's sections were read as licences; a list row's code taken as the goods; the veterinary register and the eVSD weren't held | each section's goods on the document its annex names: the Assay Chamber's act at a specialised post for precious metals, Gokhran's act and the Kimberley certificate for rough diamonds (Указ № 1137), the EEC's register or a licence for radio, the conclusion on Decision 45's form for weapons; a list row naming the code only in part, and the regulations whose goods are what they are for (007, 019, 043, 050), ask the declarant whether the goods are its products (ТК ЕАЭС ст. 84), and a certificate issued to a regulation whose rows ask a declaration stands for it (Decision 44, п. 76 «б»; 037/2016, п. 25); the veterinary certificate's establishment checked against the import permit's, the eVSD closed in Mercury within 24 hours (Приказ № 862, п. 21, 22), both flags |
| A contract of millions of roubles went without its unique number, and branded goods without a word of the rightholder (QA RC-11) | the bank's registration and the trademark weren't held | an import contract of 3 million roubles or more at the day's rate asks its УНК, which box 44 states (Инструкция ЦБ № 181-И, п. 4.1, 4.2), a flag; a line whose invoice names a trademark says the rightholder's consent or the parallel-import list (ГК ст. 1487; ПП № 506; Приказ Минпромторга № 2701; ТК ЕАЭС ст. 124), a condition. Not held: whether the trademark is on the customs IP register (customs checks it) |
| Excavators, loaders, tractors and combines came in without a word of the recycling fee, and a car's row said customs worked it out (QA RG-11) | only Decree 1291's vehicles were held | Decree 81's machines by the codes of its list's 19 sections, in the library from the official portal; the sheet names the decree and says plainly that Sila estimates no amount: the payer works it out by the decree's list (kind, power, age) and files the calculation with customs before release, which checks it (the Rules, п. 5, 11); once released, the electronic passport (ЭПТС, ЭПСМ) becomes current on customs' report of release and payment, without which the machine isn't registered (Решение Коллегии ЕЭК № 122, п. 6 «б»). Not held: the fee's amount (the coefficient tables by power and age, both decrees) |
| A rate the ЕТТ's notes set until 31 December 2026 would have gone on applying in January, and one set from a later day not at all (QA RF-02) | the tariff kept one rate a line, the one in force the day it was read | the build keeps each line's own rate and each note's rates with their days (Примечания к ЕТТ ЕАЭС); the duty estimate takes the rate in force on the declaration's day, the library card says until when a note's rate holds |
| The tariff was rebuilt by hand, and the sheet didn't say which tariff or which day's rate it used (QA RF-09) | no watch on the Commission's tariff page; no date beside the duty | the regulation watcher reads the ЕТТ's page (its amending decisions and its chapters' and notes' files) and the sugar price page daily, a new file reaching the reviewer, who rebuilds and imports it as a version of its own; the sheet says "ЕТТ ЕАЭС на ДД.ММ.ГГГГ" beside the duty, as it says the Bank of Russia's rate and its day beside the currency. Not automatic: the rebuild itself (scripts/tariff/ru/build.sh, from the Commission's PDFs) |
| Sugar was said to be one rate on an open table, not the bands Sila holds (QA RF-10) | the band of the code wasn't told | the official chapter 17 (EEC, edition of 08.03.2026) and its notes (01.11.2026) hold the price bands, so the rates stand; the band is the one of the Commission's average New York price for the month before last (Решение КТС № 131, п. 2-4; ФТС, письмо № 05-99/64181), read from its monitoring page into regulation/sugar-prices.ts (scripts/tariff/ru/sugar_prices.py); a sugar line under another period's or band's code is flagged with the code of the day, never held. The open table's "140" is December 2026's band (October's 445,74 $/t), not the tariff |
| A credit took one amendment at a time: the bank couldn't send a second while the first waited for the beneficiary, and the importer couldn't add to a request already with its bank (QA CF-04) | the rule read UCP 600 Art. 10 as one at a time | several amendments may wait at once, each accepted or rejected whole (Art. 10 (c), (e)); each records the credit's terms it changes as the bank sends it, and the credit in force is the one issued with the accepted ones' changes, in order; the beneficiary answers each, the card showing only what it changes; a presentation complying with one accepts it; a number on the credit already isn't a new amendment; the importer's second request is added to the one with its bank |
| Goods could be marked released with no declaration filed, and release before the declaration had no place: the file then read done with no declaration ever filed (QA WL-05) | the release was marked from the approval on, and a release ended the filing step | customs releases goods on a registered declaration (ТК ЕАЭС ст. 118): where the broker hasn't recorded the filing, the release is marked with the declaration's number, which records it. Goods released before their declaration, on the declarant's application (ст. 120; ст. 441 for an authorised economic operator), are recorded as that by the importer or its broker, with the application's number and what it was filed as; the declaration is then owed by the 10th of the month after the release, moved past a day off (п. 16, ст. 4 п. 6), the broker's filing step says so, and the file stays open until it is filed. Rates for such goods are the application's day's (п. 18). Customs decides the application, in its system |
| One truck carrying several buyers' goods made each buyer's file ask the truck's papers again, and parts of a split scan were lost once its dialog closed (QA RD-07) | each file stood alone; the split parts lived only in the dialog | the trip is a fact of confirmed fields: files share a TIR carnet or transit declaration number, or the tractor's plate and the day the carrier took the goods over on their consignment notes (CMR Convention Art. 4–6; TIR Convention Art. 3; ТК ЕАЭС ст. 89, 105). The truck's papers (vehicle documents, the TIR carnet and its approval, the transit declaration) sent on one file are offered on the trip's others to whoever sees both files (the broker or forwarder; an importer never reaches another buyer's file), and taking one sends it as theirs. Each buyer keeps its own consignment note, invoice and declaration. The parts of a split scan stay on hand for the session, to send each to its own file |
| Changes in Russian law reached Sila only through acts it already knew, the watcher was off on the live site and Russia's sites didn't answer from the server, and the sources Sila needs were a static "not connected" card (QA RF-06) | one environment flag per job, read at start; only known acts watched; no way to read a site that answers only from Russia | every outside source is one row in the admin's connections list (open, Russia-only, key, agreement, subscription, account), with where it stands: reading, behind, off, waiting for Russia, waiting for access. Sila's admin switches each job that reads an open or Russia-only source on or off, without a deploy; each switch is audited and survives restarts. Eleven new-act feeds read the official publication portal daily for the bodies' newest acts (the Government on imports, duties, the recycling fee and marking; the President's economic measures; the FCS; Minpromtorg; Minfin; Rosselkhoznadzor; Minselkhoz; Rosfinmonitoring), each new act to the reviewer. A gateway in Russia (RU_PROXY) reads the Russia-only sites from wherever Sila runs. (The tariff lines' Russian name column is kept in the schema: the importer writes it) |
| Russian companies were checked only against European registers (GLEIF, VIES), a broker's standing as a customs representative not at all (QA RF-07) | no reader for Russia's registers | every Russian party is looked up at the Unified State Register (egrul.nalog.ru) by its INN or OGRN: its record, OGRN, INN, KPP, address, head, the day it was registered; a broker also at the FCS register of customs representatives (the open data's newest daily file): its entry and since when, as of the file's day. Each check is dated. No record, struck off, or out of the register weighs high and is a reason it can't be so as given; another name or another number needs a look; nothing is blocked, the reviewer decides. Both answer only from Russia: read through the gateway (RU_PROXY) or once Sila runs there, switched by the admin as "registries", read again every REGISTRIES_EVERY_DAYS; switched off, what they found stays. Rosaccreditation's register has no interface for programs (its open data are monthly archives of changes): it waits for the FGIS API by agreement, as the marketplaces have it. Rosfinmonitoring's list waits for the personal account of an organisation obliged to check it |
| A scan read on a small server held the sender's Autofill open for minutes, every stated document's background read went before it, and a long scan was read to twelve pages whatever the machine (QA RD-10) | one queue for every read in the order they came; the request waited for the reading to finish; the pages read fixed in code | the reader takes a sender's read before the background's (a background read already started is finished first), reads as many files at once as `READER_OCR_AT_ONCE` says (default 1) and up to `READER_OCR_PAGES` pages of a scan (default 12; the form says which pages it read of how many); a sender asking again for a file being read joins the reading under way, and past `READER_WAIT_SECONDS` (default 25) the answer is that Sila is reading it: the form shows «Распознавание документа…» and asks again until the reading is there (`server/src/reader/engine.ts` `inTurn`, `reader.ts` `forForm`) |
| The command log kept everything every command carried for ever, people's names and papers among them, and the uploads sweep searched all of it as text; the names of the people acting for Russian companies went to Wikidata in the United States (QA AR-11, code side) | nothing ever erased from the log; a person's name sent abroad for the public office check whatever their company's country | the log keeps what a command carried and answered for `COMMAND_LOG_DAYS` (default 180), then only its name, company, person, outcome and time; at once when the account or the company leaves (`server/src/core/command-log.ts`, the hourly sweep, `auth/account-deletion.ts`, the sign-in hook, `ops/remove-companies.ts`); a command marks the uploads it named on the upload (`blobs.named_at`, migration 0043), so the sweep never reads the log; the people acting for a company in Russia aren't sent to Wikidata (152-ФЗ ст. 12: their check reads «Не проверялось»), those of a company abroad still are; `docs/compliance/isms/privacy.md` says so, and that the cross-border transfer is notified to Roskomnadzor before due diligence is switched on. Hosting in Russia, the Russian mail service and the operator's notice are the owner's |
| The hosting cards: backups kept two weeks, the monthly restore test never watched, a live deployment allowed to rest its health check so the database went unread, migrations and the app's database login (QA AR-08, AR-10, PP-10, SEC-13, code side) | the production stack (`infra/stack`) already had the write-ahead log archived, nightly encrypted exports and base backups, the restore drill, an outside monitor with alerts, rotated logs, migrations as their own step and an app login that owns nothing; what it lacked is below | backups kept 30 days (`BACKUP_KEEP_DAYS`); `backup/drill.sh` leaves its record and the monitor says when a month has gone by without a restore (`DRILL_MAX_DAYS`, 35); a production deployment without `SANDBOX=on` refuses `IDLE_AFTER_MINUTES`, so its `/api/health` reads the database every time (`server/src/config.ts`). Documents move to object storage once a night's backup passes 30 minutes (ARCHITECTURE.md A11, the monitor alerts). The hosted test deployment (Render, Neon) stays a sandbox: migrations on start, resting when idle. Hosting in Russia, where the backups are copied (`BACKUP_SYNC`) and where alerts go (`ALERT_WEBHOOK`) are the owner's |
| Goods from the Zaporozhye and Kherson regions were filed as an import from Ukraine, though Russia's law holds them its subjects (QA RC-13) | only Crimea and the Donetsk and Luhansk People's Republics were held Russia's | Запорожская and Херсонская области too, as the subjects' list in the corpus has them (Приказ Минсельхоза России № 862, ru-msh-862-2022 A3-37; `web/src/lib/sila/places.ts` `inHomeLaw`, by UN/LOCODE's region): goods from Melitopol or Skadovsk move within Russia, no import |
| Cigarettes were asked a declaration of conformity and labelling, nicotine products labelling, and neither the importer's licence; wine and whisky nothing under ТР ЕАЭС 047/2018, which comes into force on 1 January 2027 (QA RG-10) | 203-ФЗ and ТР ЕАЭС 047/2018 weren't in the library, and nothing said which technical regulations bring something into a file: 039/2016 and 048/2019 had customs lists in the tariff and no text in the library, 042's list carried the wrong year, and 053/2026 (paints) was adopted unnoticed | the licence of Rosalkogoltabakkontrol for tobacco raw material, tobacco and nicotine products and filled nicotine delivery systems (`tobacco-licence`, 203-ФЗ ст. 8 ч. 1 пп. 3–4, ст. 14 ч. 4); the declaration under 047/2018 for alcohol products arriving from 1 January 2027 (`alcohol-conformity`, with the transitional provisions, Решение Коллегии № 61 as amended by № 99, and the date of Решение Совета № 62 of 20 May 2026); no customs list for 047 exists yet, so customs doesn't ask for it and the requirement says the market does. The legal architecture: `regulation/tech-regs.ts` names every technical regulation the Commission lists, 001/2011 to 053/2026, with its text in the library, and the corpus guard fails one that comes into no file by its customs list or a requirement without saying why. 039, 047, 048 and 053 and the three decisions are in the library from the portal's Word files |

**Open, in order of weight:**

1. **Rail, done 7 December** (the mode itself is built: below). Through Kazakhstan the goods arrive in the Union at
   Kazakhstan's border, and the carriage from there on stays out of the customs value where it is shown apart (ТК ЕАЭС
   ст. 40 п. 1 пп. 4, п. 2 пп. 2): a freight invoice for the whole route takes the carriage after arrival it shows
   apart, and only the rest is added; a CPT or CIP price to a place in the Union, like a D-term one, takes off what it
   shows apart for after arrival (`incoterms.ts carriesPastArrival`, `value.ts`). The sheet and the goods card say
   what was left out.
2. **Rosselkhoznadzor's own restrictions** by disease and country (its pages per country, its news) change weekly
   and fall on single establishments, which Rosselkhoznadzor holds in FGIS Cerberus (its public register of
   third-country establishments, `cerberus.vetrf.ru/cerberus/certified/exporter/pub`): Japan's page and the news are
   watched and a change goes to the reviewer; Japan's fish, the unfriendly states' suspension, the establishment's
   place on the register (a condition) and the certificate's establishment against the permit's are rules. Checking an
   establishment against Cerberus is a register connection, with the others (ЕГРЮЛ, the accreditation register), not
   a rule. Turkmenistan's exemptions are set by the agreement's annual documents (Art. 1(1)), which no official portal
   publishes: the requirement says customs applies them. Ukraine's CIS treaty: suspended (410-ФЗ
   of 30.12.2015); its goods on Decree 1716-83's list are barred (above).
3. **The food embargo is said, never held** (ПП РФ № 778; the owner, 6 December: «мы не блокируем никаких ввозов»;
   RC-01 to RC-03): a line of a listed code and a named origin fails the origin check as a bar (Check.bars), which every
   party reads, and the broker may still approve the declaration: customs decides. The same for prohibited goods and a
   body's ban (engine.ts plainError). Its end is the decree's (lists.ts EMBARGO_TO); past it the bar stands, its
   extension flagged unchecked. Its exceptions (seed, pedigree animals, lactose-free dairy for diets, baby-food
   ingredients) are customs' and the Ministry's to apply.
4. **Preliminary information** is shown by road; by sea and air it is the carrier's filing (ст. 11) and the file says
   nothing of it.
5. **Abkhazia and South Ossetia** (QA RC-13): built, 7 December 2026. Neither is in the Union's classifier of countries
   (Решение КТС № 378, прил. 22) nor in ISO 3166-1; Russia's own ОКСМ codes them AB (895) and OS (896), and Sila now
   holds both (`countries.ts` NATIONAL_COUNTRIES), so a file from Sukhum or Tskhinval is no longer Georgia's. Their goods
   come in under Russia's agreements on the trade regime with each (28.05.2012, ratified 356-ФЗ; 02.03.2012, ratified
   354-ФЗ; read from publication.pravo.gov.ru with all their protocols): no import duty but on Annex 1's white sugar,
   ethyl alcohol and cigarettes, at the ЕТТ's rates; origin by the CIS rules of 2009 as Russia applies them (a CT-1, or
   a declaration of origin up to USD 5,000). The posts they cross: «таможенный пост МАПП Адлер» (10326040) and «МАПП
   Нижний Зарамаг» (10803050), checked against the classifier of customs bodies. The watcher reads the portal for new
   protocols. Open: the ДТ's coding of the two by the FTS's own classifier rests on ОКСМ; the FTS's order adding them
   (No. 1245 of 08.10.2008) isn't in the library from an official source.
6. **Technical regulations without a customs list** (QA RG-10; `regulation/tech-regs.ts` NOT_AT_IMPORT), each read on 7
   December 2026 from the regulation's page at the Commission (eec.eaeunion.org), which names a customs list among its
   decisions as «Перечень продукции с кодами ТН ВЭД»:
   - ТР ТС 006/2011 (pyrotechnics) has one: Решение Коллегии ЕЭК от 19.04.2012 № 30, the Commission's own file of it
     (the portal's page isn't found), read into the tariff (3604 10 000 0 and 3604 90 000 0, a certificate or a
     declaration by kind);
   - ТР ТС 012/2011 (equipment for explosive atmospheres) has none, and none is coming: Rostekhnadzor's position, put
     to the Commission's Consultative Committee on technical regulation on 26 May 2023 (the agenda of its 50th meeting,
     eec.eaeunion.org KK-50.pdf; Minpromtorg's letter of 17.03.2023 No. 25469/10), is that its open scope admits no list;
   - ТР ТС 021/2011 (food), 026/2012 (small craft): no list on their pages; food comes in by the lists of the
     regulations on its kinds and by the veterinary and phytosanitary controls;
   - ТР ЕАЭС 041/2017 (chemical products): its coming into force rests on point 4 of Council Decision No. 19 of 2017
     (the register's and notification's procedures, Council Decision No. 61 of 01.08.2025), and it has no list.
   042's list is carried as 042/2017. A list the Commission adopts later reaches Sila by the watcher of the
   Commission's list of technical regulations (`eec-technical-regulations`), and the guard asks for its row.
   Every list is read as amended (`scripts/tariff/ru/conformity_eec.py` LISTS: 41 amending decisions of 2013–2021 added
   on 7 December 2026, each applied to its own list's section of the act, every item a clause names). 004's and 020's
   lists are read as the Commission restated them in 2023 (Решения Коллегии ЕЭК от 14.03.2023 № 29 и № 28, under the
   order of bringing in goods of Council Decision No. 130 of 2021): 004's no longer names hand-held power tools,
   woodworking machines and the control apparatus, which stay under 010 and 020. The compiler prints each amendment
   clause it couldn't apply (31: mostly a code an earlier act had already replaced, or a code of an earlier edition of
   ТН ВЭД), and the list codes today's tariff doesn't hold (64): both are for a by-hand reading against the acts.

## 6. The way to a consolidated platform

What Russia has before arrival works on data the carrier or the declarant declares; none receives the trade documents
from their issuers before the goods leave and checks them against each other (`research/notes/15_ext_russia_market.md`
§9). That is the gap Sila fills.

| Stage | What | Gate to the next |
|---|---|---|
| 1. Documents | Importers and brokers run real files through Sila: documents from their issuers, read, checked before arrival, a declaration sheet ready | Real files in daily use at a few brokers |
| 2. Data for customs | Verified document packs before arrival, beside customs' own automation (FCS Orders 455 and 640 of 2026; the strategy's 100% of operations automated by 2030) | A pilot with a customs office or an electronic declaration centre |
| 3. Flow | Electronic transport documents, the conformity and veterinary registers, banks (letters of credit), rail from China | Sila is how a lane's parties exchange documents |
| 4. Core | Sila as the operator under an agreement with the state, as the labelling operator (ЦРПТ) is: a rule for every import | A public-private agreement |

## 7. Decisions the owner holds

1. The live test environment and its own database (step 3).
2. CI's release run (step 2).
3. Russian hosting, the legal entity and counsel (step 4).
4. Customs transit and partial shipments, parked until the acts are listed and read (step 9, RL-04).
5. The eBL's standing as a Russian electronic bill: an operator admitted to ГИС ЭПД and an enhanced-signature check (step 9, CF-06).
6. Consolidation (`docs/build/CONSOLIDATION.md` §3): repoint the Render service to branch `sila-ru`; move `main` to it once CI's
   release run passes; the developers' pull requests into `main`; the schedules back on. The steps in the code are done:
   one way to tell the importer's side (5), with requests for documents decided by the act table alone (C2), one table
   of which desks send each command (6), the walks' Russian cast (7).
7. A broker's file for a client off Sila: open account under a paper bill or waybill only (`policy.ts opensOn`), or design
   the client's bank steps for it.
