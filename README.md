# Sila

Sila is a trade-document and customs platform for imports into Russia: one shipment file where the importer, the
supplier, the forwarder, the shipping line or its agent, the customs broker (таможенный представитель), the banks
and customs work on the same documents. Each document comes from the party responsible for it (by account
or by a secure link), is read into fields, checked by fixed rules against the other documents and the goods'
requirements, and signed into an evidence ledger. The broker files the goods declaration (ДТ) from the file's
declaration sheet (проект декларации); customs sees the file before the goods arrive; every decision stays with the body
that owns it, recorded with its reference. The agencies (Россельхознадзор, Роспотребнадзор and the others) are not on
the platform yet: their desks and acts are built and tested, and switched off (`web/src/lib/sila/env.ts` agencies); the
permits and certificates the law asks of the trader stay documents on the file like any other.

Its rules are Russia's and the EAEU's: the EAEU Customs Code and 289-ФЗ, ТН ВЭД ЕАЭС and the Common Customs Tariff,
the Commission's lists of bans, restrictions and controls, the technical regulations, the Tax Code, currency control,
and each agency's own acts. `server/scripts/check-home.mjs` fails a commit that names another market's bodies, laws,
places or money anywhere in the repository.

Also read: `CLAUDE.md` (the product's rules), `docs/architecture/ARCHITECTURE.md` and `docs/adr/` (how it is built and
why), `brand/deck/Sila-Business-Plan-RU.pdf` (the business plan; its source, `brand/deck/build_plan_ru.py`; its market
figures, `research/notes/15_ext_russia_market.md`).

## How the pieces depend on each other

Sila doesn't hard-code what a shipment needs. It derives it, in this order:

```
the deployment profile (country, language, time, currency)  ── read by every date, amount and sentence
        │
the legal library (the acts, article by article, from their official sources)
        │  every rule cites an article; a rule citing a text the library doesn't hold fails a test
        ▼
the tariff (ТН ВЭД ЕАЭС codes, ЕТТ rates)  +  the marks the lists in force set (controls, bans, permits, conformity)
        │
        ▼
the requirements registry (per body: what fires on which goods, what is asked, of whom, by when, what follows)
        │
        ▼
the document checklist of each file (goods rules from the requirements + the mode, origin, terms and payment rules)
        │
        ├──► the document forms, the reader and the checks between documents (one table per document type)
        ├──► the workflow: the order of steps and who acts when, each step with the rule behind it
        │        └──► each party's next step, notices, reminders, e-mails, desks for customs and the agencies
        └──► the declaration sheet (its graphs filled from the checked documents; signing held until complete)
                 └──► the declaration's export, duty, taxes and fees
```

## The parts

Each: **what** it is, **where** it lives, and what is still **open**.

### 1. The deployment profile
- **What:** Russia, Russian (English beside it), roubles to 2 decimals, Moscow time, a Saturday–Sunday week.
- **Where:** `web/src/lib/sila/home.ts` (`HOME`), `web/src/lib/format.ts`, `web/src/lib/i18n.ts`.
- **Open:** Russia's public holidays (working days count the weekend only) and each post's own time zone.

### 2. The legal library
- **What:** every act an import into Russia runs under, article by article, verbatim, each with its official source,
  the wording read and the day it was read (ADR 0025). Russia's laws, codes and decrees from pravo.gov.ru in the wording
  in force, or as the publication portal published them; the EAEU's treaty, Customs Code and the Commission's decisions
  from the EAEU's legal portal, each with the acts that amend it (`web/public/law/amendments/`); the Commission's lists
  in force from its site; the technical regulations from the Commission's pages; the Bank of Russia's acts; the CIS's
  agreements from its register; conventions from their depositaries; the free trade agreements as Russia published
  them or the Commission publishes them.
- **Where:** the texts, `web/public/law/<id>.json`, built by `scripts/law/build.py` (`official.py` reads the sources,
  `segment_ru.py` splits the articles) from `scripts/law/sources.json`. The registry: `web/src/lib/sila/law-ru.ts`
  (Russia's and the EAEU's bodies and acts) and `law.ts` (the international rules and conventions, `cite()`); each
  check's rule and law, `check-law.ts`. The regulation watcher's sources: `server/src/regulation/sources.ts`.
- **Open:** text that publishers sell (the ICC's rules, the WCO's HS) is cited, not held.

### 3. The tariff, duty and the requirements registry
- **What:** ТН ВЭД ЕАЭС at 10 digits with the ЕТТ ЕАЭС rates and the notes in force, built from the Commission's
  chapters. Each line carries the marks the lists in force set: the veterinary (317), quarantine (318) and sanitary
  (299) lists, Decision 30's bans and permits, as the Commission publishes them with every amendment made; the document
  of conformity from the Commission's list for each technical regulation; the EAEU's tariff preferences for developing
  and least developed countries (8/2017). Each body's requirements fire on those marks: what is asked, of whom, by when,
  what follows. Duty: the ЕТТ rate on the customs value (ТК ЕАЭС ст. 38–40), the preference on its document of origin,
  anti-dumping duties in force; import VAT (НК РФ ст. 160, 164: 22 %, 10 % on the food and children's goods of ПП № 908
  and on registered medicines and medical devices of ПП № 688) and the customs fee (ПП № 1637); excise (НК РФ ст. 181)
  and the vehicles' recycling fee (89-ФЗ ст. 24.1, ПП № 1291) said where the goods carry them, not estimated.
- **Where:** the tariff, `web/public/data/ru-tariff.json`, built by `scripts/tariff/ru/build.sh` (`bodies_eec.py`,
  `ru_marks.py`, `conformity_eec.py`, `conformity_marks.py`, `preferences.py`); `tariff.ts`, `tariff-core.ts`,
  `hs-chapters.ts`. The registry: `web/src/lib/sila/regulation/` (`requirements.ts`, `trigger.ts`, `checklist.ts`,
  `antidumping.ts`; its README says how a requirement fires); the table of what each rule asks across the tariff,
  `docs/build/REQUIREMENTS-TABLE.md`. Duty and value: `value.ts`, `valuation.ts`, `payments.ts`, `exemptions.ts`.
- **Open:** VAT at 10 % on the rows ПП № 908 and 688 name only in part, the VAT exemptions of ПП № 1816 and 1042 (the
  latter by the ОКПД 2 code a device's registration certificate names), the amounts of excise and of the recycling
  fee, and the free trade agreements' rates (Vietnam, Serbia, Iran: the Commission's lists in force).

### 4. The document checklist and the document types
- **What:** the documents customs asks under the EAEU Customs Code: the foreign trade contract and its specifications,
  the invoice, the transport document, the packing list, permits and conformity documents, the customs value
  declaration (ДТС-1), payment documents, and what the goods' requirements add.
- **Where:** `catalog.ts` (the rules `G-*`, `P-*`, `M-*` by mode, origin, terms and payment), `regulation/checklist.ts`,
  `doc-fields.ts` (one table per document type), `library.ts`.

### 5. The reader and the checks
- **What:** documents read into fields (Russian and English; a supplier's documents in other scripts too); the checks
  between documents as fixed rules, each with its law. The AI only reads uploads into fields (`research/21_AI_SCOPE.md`);
  the sender confirms what was read with low confidence.
- **Where:** `server/src/reader/` (`engine.ts`, `rules.ts`, `fields.ts`, `claude.ts`), `doc-fields.ts`, the checks in
  `engine.ts`, their rule and law in `check-law.ts`. The model behind `READER_PROVIDER=claude` must be reachable from
  Russian hosting (`ANTHROPIC_BASE_URL`), or the rules reader works alone.

### 6. The workflow
- **What:** the order an import runs in: preliminary information to customs before arrival, the documents, the
  declaration, payment of duties and taxes, the agencies' controls, release; each step with what must have happened
  first and the rule behind it.
- **Where:** `web/src/lib/sila/workflow/flows.ts` (its table, `docs/build/WORKFLOW-TABLE.md`), `procedure.ts`,
  `process.ts`, `plan.ts` (each party's next step), `policy.ts` (who may act when), `agency.ts`, `customs-page.ts`.

### 7. The declaration
- **What:** the goods declaration (ДТ) by its graphs (Решение Комиссии ТС № 257), filled from the checked documents,
  signing held until the required graphs are filled; filed by the declarant or the customs representative through
  their own account or certified software.
- **Where:** `filing.ts` (`sheetRows`, `SHEET_GROUPS`), `wco.ts`, `declaration-page.ts`, `sheet-words.ts`.

### 8. Companies, people and signatures
- **What:** companies by ИНН, ОГРН and КПП (ЕГРЮЛ); customs representatives from their register; foreign parties by
  their own registers.
- **Where:** `kyb.ts`, `legal-forms.ts`, `diligence.ts`, `server/src/registries/`, `sign-words.ts`, ADR 0011; the
  screening lists in `server/src/screening/lists.ts`.
- **Open:** qualified electronic signatures (УКЭП, 63-ФЗ) and machine-readable powers of attorney (МЧД) for the acts
  customs and banks rely on.

### 9. Banks and money
- **What:** documentary credits and collections under UCP 600, URC 522 and eUCP; currency control (173-ФЗ, the Bank
  of Russia's Instruction 181-И: the contract the importer's bank registers); the Bank of Russia's official rates.
- **Where:** `bank.ts`, `credit.ts`, `banks.ts`, `money.ts`; rates in `server/src/reference/fx.ts`.

### 10. Transport documents
- **What:** the transport documents of each mode (the СМГС waybill by rail, the CMR consignment note by road, the bill
  of lading, the air waybill); the electronic waybill (Устав автомобильного транспорта, 259-ФЗ); eBLs.
- **Where:** `bills.ts`, `ebl-words.ts`, `server/src/dcsa` (eBL exchange with other platforms, off by a switch).

### 11. Customs posts and places
- **What:** the posts by the EAEU's classifier of customs bodies (КТО), each with the office above it; places on
  UN/LOCODE.
- **Where:** `catalog.ts` (`POSTS`); `scripts/customs/kto.py` checks them against the classifier.

### 12. Language
- **What:** Russian first, English beside it. Every screen opens in Russian, and the language menu in each header
  (Русский, English) turns it to English for whoever picks it: a supplier, forwarder or bank abroad. The choice is kept on
  the device and on the person's account. Every e-mail is written in both languages, the reader's first (Russian unless
  they chose English). A message the importer sends a company itself (a request's text, an invitation) is Russian alone to
  a company in a Russian-speaking country, Russian then English to one elsewhere. PDFs and sign-in pages: Russian, the
  sign-in pages also in English.
- **Where:** `web/src/lib/i18n.ts`, `web/src/components/i18n-provider.tsx` and `lang-toggle.tsx`,
  `web/src/lib/sila/msg-catalogue.ts` (every sentence, ICU format), `countries.ts` (`langOfCountry`, `langsOfCountry`),
  `server/src/mail/templates.ts`, `POST /api/auth/lang`; Keycloak's `supportedLocales` in
  `infra/keycloak/realm-sila.json` and the theme's `messages_ru.properties`/`messages_en.properties`; the public site's
  copy in `site.ts`.

### 13. Reference data and feeds
- **What:** the Bank of Russia's daily rates; the official pages the regulation watcher reads; price benchmarks.
- **Where:** `server/src/reference/`, `server/src/regulation/sources.ts`.

### 14. Hosting and data
- **What:** personal data of Russian citizens stored in Russia (152-ФЗ, ст. 18 ч. 5): the database, uploads, Keycloak,
  e-mail and the reader's model on Russian hosting.
- **Where:** `Dockerfile`, `infra/stack/` (Docker Compose for production), `infra/keycloak/`, `server/.env.example`,
  ADR 0006 and 0009.

### 15. Fees
- **What:** one fee, paid by the importer once, when it opens a shipment file (decision В-41, 8 December 2026): by the
  goods' approximate value in roubles, in the customs fee's bands, from 1,000 ₽ to 15,000 ₽, VAT included. Nothing else
  in the file is charged for. The importer tops up a balance (an invoice paid by bank transfer, at least the lowest
  fee); the fee is taken from it when the file opens. Sila's admins keep the fee on or off, the invoices, the top-ups
  and refunds in «Финансы».
- **Where:** `web/src/lib/sila/payments.ts` (`setupFee`, `FEE_BANDS`, `openingFee`, `MIN_TOP_UP`),
  `web/src/lib/sila/finance.ts`, `web/src/app/admin/finances`, `web/src/app/trade/balance`.

### 16. Demo data and walks
- **What:** Russian companies, banks and brokers for the demo and the tests; walks through every configuration, every
  step and every party's screens.
- **Where:** `web/src/lib/sila/seed.ts`, `server/test/journeys*.test.ts`, `web/src/app` (public pages).

## Open decisions

1. **Signatures:** Sila's own signature for parties abroad, УКЭП and МЧД for Russian parties (through a certified
   provider), and which acts need which.
2. **The pre-arrival check:** what it consists of, when it is due (before loading or before arrival), what customs
   receives and how, the identifier it carries.
3. **AI scope:** AI only reads uploads into fields and every check is a fixed rule (`research/21_AI_SCOPE.md`); the
   plan's analytics would change that.
4. **Hosting, screening lists and the ledger's anchoring.**

## Run it locally

Needs Node 22, PostgreSQL 16 and Docker (for Keycloak).

1. **A database.** `createuser -P sila` and `createdb -O sila sila_dev` (the reset script refuses any database not named
   `sila…`).
2. **Keycloak** on port 8180, with secrets of your choosing (the same two go into the server's `.env`):

   ```sh
   docker run -d --name keycloak --network host \
     -e KC_BOOTSTRAP_ADMIN_USERNAME=kcadmin -e KC_BOOTSTRAP_ADMIN_PASSWORD=<a password> \
     -e SILA_PUBLIC_URL=http://localhost:8080 -e SILA_INTERNAL_URL=http://localhost:8080 -e SILA_KC_SSL_REQUIRED=none -e SILA_KC_REALM=sila_dev \
     -e SILA_KC_CLIENT_SECRET=<16+ characters> -e SILA_KC_ADMIN_SECRET=<16+ characters> \
     -v "$PWD/infra/keycloak/realm-sila.json:/opt/keycloak/data/import/realm-sila.json:ro" \
     -v "$PWD/infra/keycloak/themes/sila:/opt/keycloak/themes/sila:ro" \
     -v "$PWD/infra/keycloak/password-blacklists:/opt/keycloak/data/password-blacklists:ro" \
     quay.io/keycloak/keycloak:26.8.0 start-dev --http-port 8180 --import-realm
   ```

3. **The screens.** In `web/`: `npm ci && NEXT_PUBLIC_SILA_MODE=live npm run build && mv out out-live`.
4. **The server.** In `server/`: `cp .env.example .env`, then set `APP_SECRET` (`openssl rand -base64 48`),
   `WEB_ROOT=../web/out-live`, `KEYCLOAK_URL=http://localhost:8180`, `KEYCLOAK_REALM=sila_dev` (the test reset deletes the sign-ins of a realm named for tests or development only) and the two Keycloak secrets. Then:

   ```sh
   npm ci
   npm run db:migrate
   npm run db:seed -- base            # the platform, customs, the agencies, the posts, the document rules
   ADMIN_PASSWORD=… npm run admin:create -- you@example.com "Your Name" admin
   npm run dev                         # http://localhost:8080
   ```

   `npm run db:seed -- demo` loads the demo's companies and files instead (with `FIXTURE_PASSWORD` set, each demo
   person gets a sign-in). `npm run db:reset` empties the database.

`server/.env.example` lists every setting the server reads; `server/src/config.ts` refuses a configuration that is
incomplete or unsafe. The outside feeds (sanctions lists, due diligence, price benchmarks, exchange rates, the regulation
watch, the reader's model, eBL exchange, chain anchoring, e-mail) are each off until set; each says in `.env.example`
what it calls and what happens when it can't be reached.

## Tests

- **Before each commit:** `bash scripts/check.sh` (types, lint of changed files, the architecture guards, the server's
  core tests). Add `--db` when server or database code changed.
- **Server:** `npm test` in `server/` (PostgreSQL, and Keycloak on 8180 with the test secrets in
  `server/vitest.config.ts`); one lane alone: `node server/scripts/test.mjs core|db`.
- **Contracts:** `npx hardhat test` in `contracts/`.
- **Live screens:** `node tests/e2e-live/<run>.cjs` in `web/`, against a server set up as CI's `live` job sets it up.
- **CI:** `.github/workflows/ci.yml` runs the quick checks on each push to `main`; its release run (Run workflow) runs
  every walk, the live suites and the contracts.

## Deploying

The app is one image (`Dockerfile`): the server and the screens from one origin. Keycloak runs beside it
(`infra/keycloak/`, its own database or schema). A new environment starts with `npm run db:seed -- base` and
`npm run admin:create`. For production data in Russia, see part 14.
