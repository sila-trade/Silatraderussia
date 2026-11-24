# Sila: the Russian adaptation

Sila is a trade-document and customs platform: one shipment file where the importer, the supplier, the forwarder, the
shipping line or its agent, the customs broker, the banks, customs and the agencies work on the same documents. Each
document comes from the party responsible for it (by account or by a secure link), is read into fields, checked by fixed
rules against the other documents and the goods' requirements, and signed into an evidence ledger. The broker files the
declaration from the file's declaration sheet; customs and the agencies see the file before the goods arrive; every
decision stays with the body that owns it, recorded with its reference.

This code began as the platform as it ran for Kuwait. What is generic (the file, the parties, the documents, the
checks, banks under UCP 600 / URC 522 / eUCP, eBLs, the ledger, the reader's engine, the screens) stayed. What was
Kuwait's (its laws, tariff, agencies, customs posts, declaration, language, time and money) has been replaced by
Russia's and the EAEU's, down to the rules' formulas, the tests' fixtures and the tools; `server/scripts/check-home.mjs`
keeps it so. This README records that work: what each piece is, where it lives, and what it changed downstream.

Also read: `docs/russia/README.md` (the handover guide: where every Kuwaiti part lives, table by table),
`brand/deck/Sila-Business-Plan-RU.pdf` (the plan this adaptation serves), `CLAUDE.md` (the product's rules),
`docs/architecture/ARCHITECTURE.md` and `docs/adr/` (how it is built and why).

## How the pieces depend on each other

Sila doesn't hard-code what a shipment needs. It derives it, in this order:

```
the deployment profile (country, language, time zones, currency)  ── read by every date, amount and sentence
        │
the legal knowledge base (the acts, article by article)
        │  every rule cites an article; a rule citing a text the base doesn't hold fails a test
        ▼
the tariff (ТН ВЭД ЕАЭС codes, rates)  +  the code lists the acts set (bans, permits, conformity)
        │
        ▼
the requirements registry (per agency: what fires on which goods, what is asked, of whom, by when, what follows)
        │
        ▼
the document checklist of each file (goods rules from the requirements + the mode, origin, terms and payment rules)
        │
        ├──► the document forms, the reader and the checks between documents (one table per document type)
        ├──► the workflow: the order of steps and who acts when, each step with the rule behind it
        │        └──► each party's next step, notices, reminders, e-mails, desks for customs and the agencies
        └──► the declaration sheet (its fields filled from the checked documents; signing held until complete)
                 └──► the declaration's export to customs, duty and fees
```

So the legal knowledge base comes first: everything below it is built from it, and each rule shows the article it rests
on to whoever reads it.

## The work, piece by piece

Each item: **what** to do, **where** in the code, **what it changes** downstream, **needs** (what has to exist first).
Legal and procedural points are starting points from the plan; confirm each against the act it names before it becomes
a rule.

### 1. The deployment profile
- **What:** the country, the language, the time zones, the working week, holidays and the currency become configuration
  instead of Kuwait's constants: RU, Russian, RUB to 2 decimals, Saturday–Sunday, Russian public holidays, and the date
  counted in the time zone of the place (Russia has eleven zones; today one zone counts every day).
- **Where:** `web/src/lib/sila/home.ts` (`HOME`, read in about 90 places), `web/src/lib/format.ts`, `web/src/lib/i18n.ts`.
- **What it changes:** every date, deadline, reminder and "due today", every amount and duty figure, the daily e-mail's
  hour, the banks' examination days (UCP 600's five banking days count working days).
- **Needs:** decisions 1–3 below. Do it first, as a refactor with Kuwait's behaviour unchanged and every test green.

### 2. The legal knowledge base
- **What:** assemble the acts a Russian import runs under, article by article, verbatim, each with its source and the day
  it was read: the EAEU Customs Code, Федеральный закон № 289-ФЗ «О таможенном регулировании», the EEC's decisions (the
  single list of goods under prohibitions and restrictions, Решение Коллегии ЕЭК № 30; the declaration's rules, Решение
  Комиссии ТС № 257), the EAEU technical regulations, 63-ФЗ (electronic signature), 152-ФЗ (personal data), 173-ФЗ and
  Instruction 181-И (currency control), 140-ФЗ (electronic transport documents), and each agency's own acts. Register
  every body and instrument, with how a rule cites an article.
- **Where:** the texts: `web/public/law/<instrument>.json`, built by `scripts/law/build.py` (with `segment.py`) from
  `scripts/law/sources.json`, hand-typed texts in `scripts/law/manual/`. The registry: `web/src/lib/sila/law.ts` (the
  bodies, the instruments, `cite()`); each check's rule and its law: `check-law.ts`. The regulation watcher's sources:
  `server/src/regulation/sources.ts`. The library screen: `library.ts` and the circulars list
  (`web/public/data/kw-circulars.json`).
- **What it changes:** it is the ground every rule stands on. The requirements (3), the checklist (4), the checks (5), the
  workflow's rules (6) and the declaration (7) cite it; the screens show the article behind each request and check; the
  library screen shows it to brokers, customs and importers; the regulation watcher tells Sila's reviewer when a source
  changes (a change never goes straight into the rules).
- **Needs:** the profile's language (1). Kuwait's instruments are removed as their rules are replaced.

### 3. The tariff and the requirements registry
- **What:** import ТН ВЭД ЕАЭС (10 digits) with the ЕТТ ЕАЭС rates (ad valorem, specific, combined), import VAT and
  excise. Put the code lists the acts set (the EEC's single list, technical regulations' scopes, licensing, the
  agencies' controls) in the registry, each list with the text that sets it. Then write each Russian body's requirements:
  what fires on which goods, origin and mode; what it asks (a permit, a certificate or declaration of conformity, a
  veterinary or phytosanitary certificate, a notification); of whom; by when; what follows when it is missing. Bodies:
  ФТС, Россельхознадзор (ФГИС «Меркурий», «Аргус»), Роспотребнадзор (СГР), Росаккредитация (registry of conformity
  documents), Минпромторг (licences), ФСБ (encryption notifications), labelling («Честный знак»).
- **Where:** the tariff: `web/public/data/kw-tariff.json`, `tariff.ts`, `tariff-core.ts`, `hs-chapters.ts`, refreshed
  by `server/scripts/refresh-tariff.ts` (`npm run ref:tariff`). The registry: `web/src/lib/sila/regulation/`
  (`requirements.ts`, `lists.ts`, `trigger.ts`, `tests.ts`, `antidumping.ts`; its README explains how a requirement
  fires). Agencies: `law.ts` (`BODIES`), `agency.ts`, `conformity.ts`. Duty and value: `valuation.ts`, `filing.ts`
  (`dutyOnFiling`), `exemptions.ts`.
- **What it changes:** in Kuwait the tariff line marks the agencies it needs; in Russia restrictions come from the EEC's
  list and the technical regulations, so triggers read the code lists rather than marks on the line. The requirements
  decide which documents each file asks for (4), which agencies see the file on their desks, what they inspect, the goods
  search, the duty estimate, and the declaration's permit and duty fields (7).
- **Needs:** the legal knowledge base (2), so every requirement cites its article.
- **Done (official inputs, 23 November 2026):** the tariff's marks read only official texts (`scripts/tariff/ru/build.sh`).
  The documents of conformity come from the Commission's list for each technical regulation, 43 lists with the acts
  amending them (`conformity_eec.py`, `conformity_marks.py`; Решение Коллегии ЕЭК № 130/2021 asks the document for the
  products these lists name). The tariff preferences come from Решение Совета ЕЭК № 8/2017 as № 99/2021 restated it,
  with the five decisions amending it since, and the user countries from приложения 2 and 3 к Решению КТС № 130 as
  № 50/2020 restated them, with three amending decisions (`preferences.py`). Each amending act is applied as it reads,
  and one the scripts can't apply stops them. The bodies' lists (Решения КТС № 317, 318, 299, Решение Коллегии № 30)
  are read in force as the Commission publishes them on eec.eaeunion.org (`bodies_eec.py`, then `ru_marks.py`), each
  section's codes checked against its text. CITES (section 2.7) names species, not codes: no line is marked from it,
  and its question is asked of the goods the veterinary and quarantine lists name. A row the sanitary list writes
  "из …" marks the line for Rospotrebnadzor without asking the registration (mark 15), as the veterinary and quarantine
  lists' part rows do (13, 14).

### 4. The document checklist and the document types
- **What:** the documents customs asks under the EAEU Customs Code: the foreign trade contract and its specifications,
  the invoice, the transport document, the packing list, permits and conformity documents, the customs value declaration
  (ДТС-1), payment documents. Add the types Russia uses that Kuwait doesn't (the contract, ДТС-1), and the checklist's
  rules for them.
- **Where:** `catalog.ts` (the rules `G-*`, `P-*`, `M-*` by mode, origin, terms and payment), `regulation/checklist.ts`
  (the goods rules built from the requirements), `doc-fields.ts` (one table per document type: what it states), the
  document library (`library.ts`).
- **What it changes:** each file's checklist (who must send what, by when); the upload forms and their fields; what the
  reader looks for; the checks between documents; what each party is asked for; the reminders; the bank's document set
  under a credit or a collection.
- **Needs:** the requirements (3).

### 5. The reader and the checks
- **What:** reading Russian documents into fields: Tesseract's `rus` model beside `eng`, the Russian labels
  ("Инвойс", "Грузополучатель", "Коносамент", "Отправитель" …) in the reader's label lists; the checks between documents
  for the new types (the contract against the invoice, ДТС-1 against the invoice and freight). The AI reads uploads only;
  every check is a fixed rule, and the sender confirms what was read with low confidence.
- **Where:** `server/src/reader/` (`engine.ts`, `rules.ts`, `fields.ts`, `claude.ts`), `doc-fields.ts`, the checks in
  `engine.ts`, their rule and law in `check-law.ts`.
- **What it changes:** how much each party types by hand; what is flagged before customs sees the file.
- **Needs:** the document types (4). The model behind `READER_PROVIDER=claude` must be reachable from Russian hosting
  (an in-country gateway, `ANTHROPIC_BASE_URL`) or the rules reader is used alone.

### 6. The workflow
- **What:** the order an import runs in, as Russian practice runs it: preliminary information to customs before
  arrival, the documents, the declaration, payment of duties (through the importer's single account), release, and the
  agencies' controls at the border, each step with what must have happened first and the rule behind it. Plus the
  pre-arrival check the plan sells (decision 5): what it consists of, when it is due, what customs receives.
- **Where:** `web/src/lib/sila/workflow/flows.ts` (each step: what precedes it, when it applies, the rule; the table it
  generates is `docs/build/WORKFLOW-TABLE.md`), `procedure.ts` and `process.ts` (the steps and their titles),
  `plan.ts` (each party's next step), `policy.ts` (who may act when), `agency.ts` (the agencies' desks), `customs-page.ts`.
- **What it changes:** who is asked to act, when, and in what order; every lead, notice, reminder and e-mail; what each
  button allows; the customs and agency desks; the walks that test every configuration.
- **Needs:** the checklist (4) and the requirements (3); its rules cite the knowledge base (2).

### 7. The declaration
- **What:** the goods declaration (ДТ) by its graphs (Решение Комиссии ТС № 257) filled from the checked documents, its
  completeness rule (signing held until the act's required fields are filled), and its export in the FCS's electronic
  format, filed through the declarant's account or certified software. The broker is a customs representative (реестр
  таможенных представителей).
- **Where:** `filing.ts` (`sheetRows`, `SHEET_GROUPS`), `wco.ts`, `declaration-page.ts`, `sheet-words.ts`; "MicroClear"
  (Kuwait's customs system) in about 45 places.
- **What it changes:** the broker's sheet and its signing; customs' view of the file; the declaration fee the plan
  charges (12,000 ₽).
- **Needs:** the tariff and duty (3), the documents (4), the workflow (6).

### 8. Companies, people and signatures
- **What:** company registration by ИНН, ОГРН and КПП from ЕГРЮЛ (ФНС); customs representatives from their registry;
  foreign parties as today. Qualified electronic signature (УКЭП, 63-ФЗ) and machine-readable powers of attorney (МЧД)
  for the acts customs and banks rely on (decision 4).
- **Where:** `kyb.ts`, `legal-forms.ts`, `diligence.ts`, `server/src/registries/`, the signing dialogs, `sign-words.ts`,
  ADR 0011; the screening lists in `server/src/screening/lists.ts`.
- **What it changes:** sign-up and verification; who may sign which act; the evidence each signature leaves in the
  ledger; which sanctions lists flag a counterparty.
- **Needs:** the profile (1); decision 4.

### 9. Banks and money
- **What:** UCP 600, URC 522 and eUCP stay. Murabaha (Islamic financing by Kuwaiti banks) goes off. Currency control
  comes in: the unique contract number the importer's bank registers for import contracts (Instruction 181-И). Exchange
  rates from the Bank of Russia.
- **Where:** `bank.ts`, `credit.ts`, `banks.ts`, `money.ts` (Murabaha across about 20 files); rates in
  `server/src/reference/fx.ts`.
- **What it changes:** the payment steps and the bank's desk; the contract as a document (4); amounts in roubles.
- **Needs:** the profile (1), the contract document type (4).

### 10. Transport documents
- **What:** 140-ФЗ moves transport documents to electronic form through accredited operators: an integration point for
  road first, other modes later. eBLs stay as they are.
- **Where:** `bills.ts`, `ebl-words.ts`, `server/src/dcsa` (eBL exchange with other platforms, set aside by a switch).
- **What it changes:** where the transport document comes from (an operator rather than an upload).
- **Needs:** the workflow (6).

### 11. Customs posts and places
- **What:** the customs bodies' classifier (8-digit codes), each post with its time zone; places stay on UN/LOCODE.
- **Where:** `catalog.ts` (`POSTS`: seven Russian posts, their codes, names and the customs offices above them as the
  EAEU's classifier of customs bodies gives them, КТО, nsi.eaeunion.org dictionary 2054; `scripts/customs/kto.py` checks
  them against it).
- **What it changes:** where a file is declared and released, the customs desk it reaches, the day its dates count in.
- **Needs:** the profile (1).

### 12. Language
- **What:** Russian in every sentence, e-mail, PDF and sign-in page, English beside it (decision 1: the second slot is
  Russian). Arabic, the first market's language, is gone from the product: its slot in every text (`Bi = { en, ru }`),
  its helpers (counts, gender, right-to-left marks), its font, the sign-in theme's Arabic messages and the walks' Arabic
  checks. The reader still reads Arabic-script supplier documents and the screening still matches Arabic names on the
  sanctions lists: those are the documents and lists, not the interface.
- **Where:** `web/src/lib/i18n.ts`, `web/src/lib/sila/msg-catalogue.ts` (about 3,000 sentences, ICU format), Keycloak's
  `supportedLocales` (`["ru", "en"]`, default `ru`) in `infra/keycloak/realm-sila.json` and the theme's
  `messages_ru.properties`. The public site's copy is in `site.ts`.
- **What it changes:** everything each party reads.

### 13. Reference data and feeds
- **What:** the Bank of Russia's daily rates; the FCS's, the EEC's and the agencies' pages for the regulation watcher;
  price benchmarks (check what is published: detailed Russian trade statistics haven't been public since 2022).
- **Where:** `server/src/reference/` (rates, Comtrade prices, country risk), `server/src/regulation/sources.ts`.
- **What it changes:** the valuation check, duty in roubles, the reviewer's alerts on changed sources.
- **Needs:** the knowledge base (2) for the sources.

### 14. Hosting and data
- **What:** personal data of Russian citizens stored in Russia (152-ФЗ, art. 18(5)): a Russian host for the database,
  uploads, Keycloak, e-mail and the reader's model. Decide whether the ledger anchors on a public chain (it works
  without).
- **Where:** `Dockerfile`, `infra/stack/` (Docker Compose for production), `infra/keycloak/`, `render.yaml` (a
  template for Render, not for Russian data), `server/.env.example`, ADR 0006 and 0009.
- **What it changes:** where everything runs; which outside services are reachable.
- **Needs:** decision 7.

### 15. Fees and billing
- **What:** the plan's fees, paid by the importer in roubles: 3,000 ₽ per shipment checked, 12,000 ₽ per declaration.
  There is no billing module today.
- **Where:** new.
- **What it changes:** opening a file and giving Sila the declaration.
- **Needs:** the pre-arrival check (6) and the declaration (7).

### 16. Demo data, walks and the public site
- **What:** Russian companies, banks and brokers for the demo and the tests; walks for the Russian configurations; the
  public site's examples. The document packs for manual runs are made for each market as it needs them, not kept here.
- **Where:** `web/src/lib/sila/seed.ts`, `server/test/journeys*.test.ts` (every
  configuration, every step, every party's screens), `web/src/app` (public pages).
- **What it changes:** what the tests prove; what a prospect sees.
- **Needs:** each piece above as it lands: every step comes with its walk.

## Decisions to take first

1. **Languages:** a third language in every sentence (`{ en, ar, ru }`), or the second slot becomes the deployment's
   language (Arabic in Kuwait, Russian in Russia). The second keeps one translation per deployment.
2. **One code base or a fork:** one code base with a deployment profile keeps every fix to the shared rules flowing both
   ways; a fork starts faster and diverges.
3. **Time:** each date in its place's zone.
4. **Signatures:** Sila's own signature for parties abroad, УКЭП/МЧД for Russian parties (through a certified provider),
   and which acts need which.
5. **The pre-arrival check:** what it consists of, when it is due (before loading or before arrival), what customs
   receives and how, the identifier it carries.
6. **AI scope:** today AI only reads uploads into fields and every check is a fixed rule (`research/21_AI_SCOPE.md`). The
   plan's analytics would change that.
7. **Hosting, screening lists and the ledger's anchoring.**

## Run it locally

Needs Node 22, PostgreSQL 16 and Docker (for Keycloak).

1. **A database.** `createuser -P sila` and `createdb -O sila sila_dev` (the reset script refuses any database not named
   `sila…`).
2. **Keycloak** on port 8180, with secrets of your choosing (the same two go into the server's `.env`):

   ```sh
   docker run -d --name keycloak --network host \
     -e KC_BOOTSTRAP_ADMIN_USERNAME=kcadmin -e KC_BOOTSTRAP_ADMIN_PASSWORD=<a password> \
     -e SILA_PUBLIC_URL=http://localhost:8080 -e SILA_INTERNAL_URL=http://localhost:8080 -e SILA_KC_SSL_REQUIRED=none \
     -e SILA_KC_CLIENT_SECRET=<16+ characters> -e SILA_KC_ADMIN_SECRET=<16+ characters> \
     -v "$PWD/infra/keycloak/realm-sila.json:/opt/keycloak/data/import/realm-sila.json:ro" \
     -v "$PWD/infra/keycloak/themes/sila:/opt/keycloak/themes/sila:ro" \
     -v "$PWD/infra/keycloak/password-blacklists:/opt/keycloak/data/password-blacklists:ro" \
     quay.io/keycloak/keycloak:26.8.0 start-dev --http-port 8180 --import-realm
   ```

3. **The screens.** In `web/`: `npm ci && NEXT_PUBLIC_SILA_MODE=live npm run build && mv out out-live`.
4. **The server.** In `server/`: `cp .env.example .env`, then set `APP_SECRET` (`openssl rand -base64 48`),
   `WEB_ROOT=../web/out-live`, `KEYCLOAK_URL=http://localhost:8180` and the two Keycloak secrets. Then:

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
`npm run admin:create`. For production data in Russia, see item 14.
