# Sila Russia: where it stands and what comes next

29 November 2026. For the team taking the Russian platform forward. What runs, how well it reads and checks a
shipment's documents, how to run everything, and the next steps in order, with what each needs.

## 1. Where it stands

### What runs where

| What | Where | State |
|---|---|---|
| The demo site | Render, static site `sila-ru` (https://sila-ru.onrender.com), branch `claude/happy-euler-oet404` | Live on the branch's latest commit. Demo mode: the data lives in the browser, an uploaded document is not read |
| The server (API, reader, database, sign-in, e-mail, PDFs, evidence ledger) | Not deployed for Russia | Runs locally and in CI only |
| CI's release run (every walk, the browser suites, the contracts) | GitHub Actions, run by hand | Last passed on 25 November (`beea63d`); the commits since have run the core lane only (`scripts/check.sh`) |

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

Tests: 11,914 server tests pass (types, lint, the guards, the rules core, the walks' sample); the reader alone has 411.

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

1. **Simulated runs instead of real documents.** No real documents are available, so whole shipments are generated
   from the public templates of each document (the official forms above, and the layouts suppliers, carriers and
   chambers publish), run through the real reader, the readings taken as the senders' entries, and the platform's own
   checks run on the file: a clean shipment must pass, and each planted defect (packages or weights that disagree, a
   wrong code, Incoterms rule or consignee, an expired certificate, an invoice that doesn't add up) must be caught by
   its check. Every defect found is fixed where it starts, in the rules core or the reader, never around it, and held
   by a test. How to build and run them: section 4.
2. **CI's release run on the latest commit** (about 30 minutes of Actions time): every walk, the browser suites and the
   contracts. Nothing goes to a live server that hasn't passed it.
3. **A live Russian test environment**, test data only: the server with the reader and OCR, sign-in (Keycloak), its own
   database (never a database another platform uses), e-mail. Then a full file can be run by every party, uploads read.
   Needs the owner's OK for the hosting and the database.
4. **Russian hosting before any real company's data.** Federal Law 152-ФЗ art. 18(5): Russian citizens' personal data
   are stored in Russia. With it: a Russian legal entity, Russian counsel on sanctions, qualified electronic signatures
   (КЭП, Federal Law 63-ФЗ) beside Sila's own signing, and the duties customs and banks set for their vendors (Federal
   Law 325-ФЗ on critical information infrastructure).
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

## 4. Simulated runs: how to build and run them

None has been run yet. The routes and the chain below were read off the code on 29 November. Put the harness in
`server/scripts/simulate-runs.ts`, with an npm script beside `reader-eval`.

**What a run is.** One shipment opened in the demo world. Every document it asks for is generated from a public template
and read by the real reader. Each is then sent the way its sender would send it, and the file's checks are compared with
the defect that was planted.

**The world.** `seed(AT)` from `@core/seed`, with `setEnv({ fabricate: false, sandbox: true, now })` and the tariff
loaded (`installServerEnv()`, `loadTariffFile(tariffPath())`), as `server/test/manual12.test.ts` sets it up. The
importer is `gorizont` (ООО «Горизонт Трейд», ОГРН 1187746512348), the supplier `ningbo`, the broker `tpartner`. Open
the file with `COMMANDS.createShipment`, then `COMMANDS.acceptShipment` by the broker.

**The routes and what each asks for** (code 9405420039, on open account, from China):

| Route | `createShipment` | Documents asked for (who sends them) |
|---|---|---|
| Sea | `mode: "sea", post: "spb", incoterm: "CIF Saint Petersburg", billKind: "swb"` | INV, PROFORMA, BL (a sea waybill), INSCERT (ningbo); CONTRACT, MANDATE, COC (gorizont); DO (tpartner) |
| Air | `mode: "air", post: "airport", incoterm: "CPT Moscow"` | INV, PROFORMA, AWB (ningbo); CONTRACT, MANDATE, COC (gorizont) |
| Road | `mode: "land", post: "pogranichny", incoterm: "DAP Moscow"` | INV, PROFORMA, CMR (ningbo); CONTRACT, MANDATE, COC (gorizont) |

Each asks for the packing list with the invoice (ст. 108 п. 2). It comes off once an invoice gives each line's packages,
gross and net weight and marks, except for food, a credit that calls for it, or a partial shipment. By air there is no
delivery order: the terminal releases the goods on customs' electronic release notice, against the air waybill and a
power of attorney.

**The documents.** Build each one from the templates in `server/scripts/reader-forms-ru.mjs`: the certificate of
conformity on its Decision 293 form, the CMR's 24 boxes, IATA's air waybill, a carrier's bill of lading, a Chinese
supplier's invoice. Fill them with the file's own parties, goods and dates, and render them to PDF with Playwright. Then
make the upload formats with the functions in `server/scripts/reader-formats.mjs`: at least `pdf`, `scan` and `photo`.
Keep what each document states beside it as its truth.

**The sender, as the product has it.** Each document goes through the same chain the upload form runs
(`web/src/components/sila/submit.tsx`, `autofill.tsx`):

1. `readWithRules(type, bytes, { local: true })` (`server/src/reader/rules.ts`).
2. `prefill(reading, 0.9)` (`server/src/reader/fields.ts`; 0.9 is `READER_CHECK_BELOW`'s default).
3. `withReading(startEntry(type, s, st, owner), { mode: "prefill", entered, doubt, type }, parties, s.exporter)`
   (`web/src/lib/sila/form-reading.ts`). `parties` is the file's parties under their English names, as the form passes
   them.
4. The simulated sender keeps every field read as sure. It types the truth into every field marked for checking or left
   blank, and into whatever `entryMissing` still asks for. Each of these counts as the sender's work. A field read as
   sure that differs from the truth stays wrong, and that is the defect that matters most.
5. `entryProblem` must return null. Anything else means the form refuses to sign: record it.
6. `COMMANDS.submitDocument(st, actor(owner), id, key, file, "link", confirmed, entryOut(entered, type, s.payment))`. A
   transport document needs `confirmed.dates` (etd and eta); a bill of lading also needs its containers.
7. Read `checks` on the file.

**What to plant.** One defect per run, each beside a clean run of the same route, with the check (`engine.ts`) that must
catch it:

| Defect | Check that must fail |
|---|---|
| A line's amount isn't quantity × price, or the total isn't the sum of the lines | `math` |
| The invoice is on another Incoterms rule than the deal (FOB Ningbo on a CIF file) | `terms` |
| A code that isn't in the ТН ВЭД | `hs` |
| The transport document's packages or gross weight differ from the invoice's | `weights` |
| The waybill, CMR or air waybill names another consignee | `consignee` |
| The certificate expires before arrival | `validity` |
| An air waybill or container number with a wrong check digit | `references` |
| The invoice's goods are under another code than the one the file declares | `declared` |

A clean run must have no check that fails or warns because of a document. A planted run must fail its own check, name
the document, and fail nothing else.

**The report.** For each format: the fields read right, marked for checking, and wrong as sure; the fields the sender had
to type; the refusals; and for each run, the checks expected against the checks got.

**Fixing at the root.** Each wrong outcome is fixed where it starts, never in the harness: the reader
(`server/src/reader/rules.ts`, `engine.ts`), the form's table (`web/src/lib/sila/doc-fields.ts`), or the check
(`engine.ts`). Each fix gets a test in `server/test/` that holds it, then `bash scripts/check.sh`.

**Two things found by reading the code, both settled on 29 November:**

- A consignee printed in Russian (ООО «Горизонт Трейд», or in full as Общество с ограниченной ответственностью
  «Горизонт Трейд») matched no company, because the form compared Latin letters only. Fixed at the root: one matcher
  (`parties.ts printedParty`, `sameCompany`) compares every name a company has, in English and Russian, sets the
  Russian legal forms aside (`legal-forms.ts`), and matches by the ИНН or ОГРН printed beside a name.
- The packing list isn't missing. It is asked with the invoice, and comes off once an invoice gives each line's
  packages, gross and net weight and its marks (ТК ЕАЭС ст. 108 п. 2). The `weights` check then compares it with the
  transport document, or compares the invoice where the invoice carries them. Run on sea, air and road, both ways.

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

A certificate of origin is asked only where a measure turns on origin (ст. 29): a tariff preference, an anti-dumping
rate that names producers, or an invoice that doesn't state each line's origin. None of the 85 walks says anything of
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

**Open, in order of weight:**

1. **Rail, what's left** (the mode itself is built: below). The freight's place of arrival in the Union through
   Kazakhstan (Kazakhstan's border, ТК ЕАЭС ст. 40) is the freight invoice's to state; Sila doesn't split a freight
   invoice by border.
2. **Russia's bilateral free trade agreements** with Azerbaijan, Turkmenistan and Georgia: their goods are estimated at
   the full rate (СТ-1 under the CIS rules for Azerbaijan, as the FCS applies it). Their texts aren't in the library yet:
   none was found on an official portal Sila reads (pravo.gov.ru, the CIS register). Ukraine's: suspended (410-ФЗ of
   30.12.2015).
3. **The food embargo is a warning, not a stop** (ПП РФ № 778): its exceptions (seed, pedigree animals, lactose-free
   dairy for diets, baby-food ingredients) are customs' and the Ministry's to apply. Kept so, on the owner's word:
   customs decides, Sila warns.
4. **Preliminary information** is shown by road; by sea and air it is the carrier's filing (ст. 11) and the file says
   nothing of it.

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
