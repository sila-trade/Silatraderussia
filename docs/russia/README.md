# Adapting Sila for Russia: developer handover

This is the starting point for adapting Sila to the Russian plan: the business plan in
`brand/deck/Sila-Business-Plan-RU.pdf` (its source, `brand/deck/build_plan_ru.py`; its market figures,
`research/notes/15_ext_russia_market.md`; its revenue model, `research/models/russia-financials/plan.py`).

It says what Sila is today, how the code is built, which parts are generic and which are Kuwait's, where each Kuwaiti
part lives and what the Russian plan needs in its place, the decisions to take with the owner before writing code, and
an order of work. Legal and procedural points about Russia are given as the plan states them or as starting points;
each is to be confirmed against the act it names before it becomes a rule.

## 1. Start here

1. **Run it.** The root `README.md` says how: a database, Keycloak, the live build, the server, the seed. Sign in,
   open a shipment as an importer, send documents from the supplier's link, approve the declaration as the broker.
2. **Read, in this order:** the root `README.md` (the work, piece by piece, and what each piece changes), `CLAUDE.md`
   (the product's rules), `docs/architecture/ARCHITECTURE.md` (how it is built), `docs/adr/README.md` (the decisions),
   `docs/build/FACTS-PLAN.md` (the architecture rule: one function per fact).
3. **Before each commit:** `bash scripts/check.sh` (types, lint, the guards, the core tests: about four minutes).
   `--db` when server or database code changed.

## 2. What Sila is today

A shipment file where every party to an import works on the same documents: importer, supplier, forwarder, shipping
line or its agent, customs broker, banks, customs and the agencies. Each document comes from the party responsible for
it (by account or by a secure link, no account needed), is read into fields, checked by fixed rules against the other
documents and the goods' requirements, and signed into an evidence ledger. The broker files the declaration from the
file's declaration sheet; customs and the agencies see the file before the goods arrive; decisions stay with whoever
owns them, recorded with their reference.

It runs end to end for sea, air and road; advance payment, open account, documentary collections (URC 522), letters of
credit (UCP 600, eUCP); paper bills, telex release, sea waybills and electronic bills of lading; one or several
suppliers; shipping guarantees, trust receipts and Murabaha financing. Every configuration is walked by machine at every
step (`server/test/journeys*.test.ts`).

**What the Russian plan asks of it** (the deck, slides 2, 16, 19, 20, 26, 27):

- **A pre-arrival check of every import, mandatory from 2027**, on the Egyptian model (ACI, 2021): each shipment's
  documents come into Sila from the parties to the deal and are checked before the goods arrive; customs sees the
  result; the decision stays with customs (ФТС), in its own system. Paid by the importer: 3,000 ₽ per shipment.
- **Declarations** prepared from the checked documents, ready when the goods arrive: 12,000 ₽ per declaration, for
  importers who give Sila the declaration.
- **Any mode** (sea, air, road and rail), **any origin**, **any payment terms**; banks join where they take part.
- **Analytics** for business and the state (prices, supply chains, risk). Note: the product's rule today is that AI
  only reads uploads into fields, and every check and signal is a fixed rule (`research/21_AI_SCOPE.md`). The deck's
  "AI analyses each deal" is a decision for the owner before it is built.

## 3. How the code is built

| Part | Where | What to know |
|---|---|---|
| The rules core | `web/src/lib/sila/` | Plain TypeScript, no React, no I/O. The same code runs in the browser and on the server (ADR 0001). |
| The model | `types.ts`, `catalog.ts`, `doc-fields.ts` | The file, its parties, its checklist; the document types and what each states (one table per type: the form, the reader and the checks read it). |
| Facts | `engine.ts`, `bills.ts`, `bank.ts`, `open.ts`, `money.ts` … | One function per fact (where the originals are, what is open, who acts next). Nothing else reads the raw state: `server/scripts/check-facts.mjs` fails the build if it does. |
| Rules and acts | `policy.ts`, `actions.ts`, `procedure.ts` | Every change is an action that checks its rule in `policy.ts` first; every button reads the same rule. |
| What each party is told | `plan.ts`, `*-words.ts`, `msg-catalogue.ts` | Every sentence is one entry in the message catalogue (Russian and English, ICU format), filled from facts at read time. Screens hold no text of their own (`check-wording.mjs`). |
| Requirements of the goods | `regulation/` (see its README) | Which documents, permits and tests the goods need, from the tariff's marks and each agency's law. |
| Screens | `web/src/app`, `web/src/components` | Next.js, static export; the live build is served by the app server. Pages are drawn from page models in the core. |
| Server | `server/src` | Fastify, PostgreSQL (Drizzle), Keycloak sign-in, commands through the core, uploads, e-mail, the reader (`reader/`), reference data (`reference/`), screening, the ledger, eBL interop. |
| Tests | `server/test` | The core tests and the walks (`journeys.test.ts`: every configuration, every step, every party's screens). A fix comes with a test that fails without it. |

## 4. What stays as it is

The file and its parties, the document checklist engine and the checks between documents, the reader's engine, the
evidence ledger, signatures as acts with their evidence, banks under UCP 600, URC 522 and eUCP, eBLs, places
(UN/LOCODE, any country), the page models, the e-mail outbox, accounts and roles. These follow international practice
and carry no country.

## 5. What is Kuwait's, where it lives, and what Russia needs

| Area | Where it lives | Kuwait today | Russia (to confirm against each act) |
|---|---|---|---|
| The deployment's home | `web/src/lib/sila/home.ts` (`HOME`, used in about 90 places) | Country KW, time zone Asia/Kuwait, Friday–Saturday weekend, KWD to 3 decimals | RU, RUB to 2 decimals, Saturday–Sunday, Russian holidays. **Eleven time zones**: today one zone counts every day ("the Kuwait day"); Russia needs the day of the place (the post, the bank). |
| Languages | `web/src/lib/i18n.ts` (`Bi = { en, ar }`), `msg-catalogue.ts` (2,983 sentences), about 8,000 `b(en, ar)` pairs in the core; RTL in `bidi.ts`; Keycloak `supportedLocales: ["en", "ar"]` | English and Arabic in every sentence, e-mail and PDF | Russian. The public site already has Russian copy (`Tri`, `site.ts`); the product does not. See decision 1. |
| Tariff | `web/public/data/kw-tariff.json` (13,430 lines), `tariff.ts`, `tariff-core.ts`, `hs-chapters.ts`; refreshed by `npm run ref:tariff` (`server/scripts/refresh-tariff.ts`) | Kuwait's 12-digit lines of the GCC tariff, Arabic official names, each line marking the agencies whose approval it needs | ТН ВЭД ЕАЭС (10 digits) and the ЕТТ ЕАЭС rates (ad valorem, specific, combined), import VAT and excise. Prohibitions and restrictions don't sit on the tariff line: they come from the EEC's single list (Решение Коллегии ЕЭК № 30) and the technical regulations. |
| Duty and value | `valuation.ts`, `value.ts`, `filing.ts` (`dutyOnFiling`), `server/src/reference/fx.ts` | Duty in KWD at the Central Bank of Kuwait's rate; GCC origin rules | Customs value per the EAEU Customs Code (the customs value declaration, ДТС-1); customs fees; the Bank of Russia's official rate (cbr.ru publishes it daily). Done: the EAEU's tariff preferences replace the GCC origin rules (Договор о ЕАЭС ст. 36: 75% of the ЕТТ rate on goods of a developing country, none on a least developed one's, on the goods of Решение Совета ЕЭК № 8; proof per Решение № 60: form A, or the exporter's declaration up to EUR 5,000). `scripts/tariff/ru/preferences.py` marks the tariff's lines, `catalog.ts` keeps the user countries, `engine.ts` `originClaim` reads the proofs. |
| Customs posts | `catalog.ts` (`POSTS`: 7 posts) | Shuwaikh, Shuaiba, Doha, the airport, Nuwaiseeb, Salmi, Abdali | The customs bodies classifier (8-digit codes), each post with its time zone. |
| Agencies and their requirements | `law.ts` (`BODIES`), `regulation/requirements.ts`, `regulation/lists.ts`, `conformity.ts`, `agency.ts`, `seed.ts` | PAFN, PAI, MOH, MOCI, KUCAS and the others, each with its law and the codes it covers | Россельхознадзор (veterinary and phytosanitary; ФГИС «Меркурий», «Аргус»), Роспотребнадзор (СГР), Росаккредитация (registry of conformity certificates and declarations under the EAEU technical regulations), Минпромторг (licences), ФСБ (encryption notifications), labelling («Честный знак»). `regulation/lists.ts` already holds code lists with the text that sets them: the EEC's lists fit that shape. |
| The document checklist | `catalog.ts` (the rules `G-*`, `P-*`, `M-*`), `regulation/checklist.ts` | Kuwait's import rules (e.g. Customs Instructions 43/2024 on origin and packing lists, 24/2024 on invoice attestation) | The documents customs asks under the EAEU Customs Code: the foreign trade contract and its specifications, invoice, transport document, packing list, permits, the customs value declaration, payment documents. |
| The declaration | `filing.ts` (`sheetRows`, `SHEET_GROUPS`), `wco.ts`, `declaration-page.ts`, `sheet-words.ts`; "MicroClear" in about 45 places | A sheet grouped as Kuwait's customs system asks it; the broker keys it into MicroClear | The goods declaration (ДТ) by its graphs (Решение Комиссии ТС № 257) and the FCS's electronic formats; filed through the participant's account or certified software. The broker is a customs representative (реестр таможенных представителей). |
| Companies and people | `kyb.ts`, `legal-forms.ts`, `diligence.ts`, `server/src/registries/` (GLEIF, VIES) | Commercial registration, import licence, broker licence, checked by Sila's team | ИНН, ОГРН, КПП from ЕГРЮЛ (ФНС); the customs representatives' registry; foreign parties as today. Kuwait's import licence has no Russian counterpart as such. |
| Signatures | ADR 0011, `sign-words.ts`, the signing dialogs | A company signature: the signer's name and a code sent by e-mail, recorded in the evidence ledger | Documents customs and banks rely on need a qualified electronic signature (УКЭП, 63-ФЗ) and, for employees, a machine-readable power of attorney (МЧД). See decision 4. |
| Banks | `bank.ts`, `credit.ts`, `banks.ts`, `money.ts`; Murabaha across about 20 files | UCP/URC/eUCP (generic); Murabaha (Islamic financing by Kuwaiti banks); trust receipts | UCP/URC/eUCP stay. Murabaha off. Currency control: the unique contract number a bank registers for import contracts (Instruction 181-И). |
| Transport documents | `bills.ts`, `ebl-words.ts`, `server/src/dcsa` (set aside by a switch) | Paper bills, telex release, eBLs issued in Sila | The plan cites 140-ФЗ: transport documents only electronic, through accredited operators, from 1 September 2026. An integration point for road (and later other modes). |
| Reference data and feeds | `server/src/reference/` (FX, Comtrade prices, country risk), `server/src/regulation/sources.ts` (customs.gov.kw, kpa.gov.kw, pafn.gov.kw …), `web/public/data/kw-circulars.json` | Kuwait's sources | The Bank of Russia's rates; the FCS, the EEC and the agencies' sources; price data (check what is published: detailed Russian trade statistics have not been public since 2022). |
| Screening | `server/src/screening/lists.ts` | UN, EU, OFAC, UK, US lists | Decide which lists apply in Russia (Росфинмониторинг's lists; Western lists would flag many ordinary counterparties). |
| The reader | `server/src/reader/` (`rules.ts` labels, `engine.ts` Tesseract `ara` + `eng`) | Reads English and Arabic documents | Add Tesseract's `rus` model and the Russian labels ("Инвойс", "Грузополучатель", "Коносамент" …) to the rules' label lists. |
| Evidence ledger | `server/src/ledger`, `contracts/` (anchoring on a public chain, ADR 0009) | Anchoring optional, off until set | Decide whether a public chain is acceptable; the ledger works without anchoring. |
| Hosting and data | `Dockerfile`, `infra/stack/`, `render.yaml`, ADR 0006 | EU hosting for Test; Kuwait hosting for production data | Personal data of Russian citizens stored in Russia (152-ФЗ, art. 18(5)): a Russian host for the database, uploads, Keycloak and e-mail. |
| Demo and examples | `web/src/lib/sila/seed.ts` | Kuwaiti importers, banks, brokers; document packs | Russian companies for the demo and the walks; the packs for manual runs are made for each market as it needs them, not kept in the repo. |
| Fees | none | Free for brokers; no billing | The plan's fees: 3,000 ₽ per shipment checked, 12,000 ₽ per declaration, paid by the importer in roubles. A billing module. |

## 6. Decisions to take with the owner first

1. **Languages.** Either a third language in every sentence (`{ en, ar, ru }`: about 3,000 catalogue entries and 8,000
   pairs to fill, and the Kuwait product carries Russian it doesn't need), or the second slot becomes the deployment's
   language (`ar` in Kuwait, `ru` in Russia, its direction from the deployment). The second keeps one code base and
   one translation per deployment; it is a mechanical rename across the core with the catalogue as the pivot.
2. **One code base or a fork.** One code base with a deployment profile (`HOME` becomes configuration: country, posts,
   tariff, agencies, rules, languages, time zones) keeps every fix to the shared rules (banks, documents, checks)
   flowing both ways. A fork starts faster and diverges. Recommended: one code base, the profile introduced first with
   Kuwait's behaviour unchanged and its tests green, then Russia's data as a second profile.
3. **Time.** One home time zone today. Russia needs each date counted in its place's zone.
4. **Signatures.** Whether Sila's own signature stays for the parties abroad and УКЭП/МЧД is added for Russian parties
   (through a certified provider), and which acts need which.
5. **The pre-arrival check as a product.** What a shipment's check consists of, when it is due (before loading, as in
   Egypt, or before arrival), what customs receives and how, and the identifier it carries.
6. **AI scope.** Whether the deck's analytics change the rule that AI only reads uploads (section 2).
7. **Hosting, screening lists and the ledger's anchoring** (section 5).

## 7. Suggested order of work

1. **The profile, Kuwait unchanged.** `HOME` and the Kuwait data behind one deployment profile; a date's zone from its
   place; the language slot (decision 1). Every test stays green: this is a refactor, nothing visible changes.
2. **Reference data for Russia.** The tariff import (ТН ВЭД ЕАЭС with rates) through `refresh-tariff.ts`'s pattern;
   the posts; the Bank of Russia's rates; holidays.
3. **Requirements.** The EEC's lists and the agencies' rules in `regulation/`, each requirement with the act it rests
   on (the registry's format holds that already); the conformity registries.
4. **The checklist and the documents.** The contract and the customs value declaration as document types
   (`doc-fields.ts` gives each type its form, reader fields and checks in one table); the reader's Russian labels.
5. **Companies, people and signatures.** ИНН/ОГРН registration; УКЭП/МЧД (decision 4).
6. **The declaration.** The ДТ sheet from the checked documents and its export in the FCS's format.
7. **The pre-arrival check and fees** (decision 5), then hosting in Russia.

At each step: a walk (`server/test/journeys*.test.ts`) for the Russian configurations, so every party's screens are checked at
every step by machine, as Kuwait's are.

## 8. How the codebase is kept

- One function per fact; nothing reads the state outside them (`check-facts.mjs`).
- Every sentence is in the message catalogue, filled from facts; no screen writes its own text (`check-wording.mjs`).
- Every action checks its rule in `policy.ts`, and the button reads the same rule.
- Names come from practice: each document and act by the name its rules use, never a coined one.
- A defect is fixed where its fact lives, with a test that fails without the fix, and a guard where its whole class
  can be caught.
- Test what the change touches: `scripts/check.sh` before a commit; the full walks and the live suites run in CI's
  release run.

## 9. Where the adaptation stands (23 November 2026)

Done on this branch, each with its tests green (`bash scripts/check.sh`):

- **One language.** The deployment speaks Russian only (`HOME.language`); every catalogue sentence, refusal, check,
  step, notice and e-mail has its Russian, and lines composed from parts take each part's Russian. A crawl of the
  built site in Russian (466 pages, every kind of user, every tab of the demo files, the request links) finds no
  English sentence and no Kuwait term; the walks list any that remain where `RU_AUDIT` names a file
  (`server/test/journeys.test.ts`).
- **Tariff and payments.** ТН ВЭД ЕАЭС (10 digits) with the ЕТТ's rates, the EAEU's preferences, the EAEU's anti-dumping
  register, import VAT and the customs fee (`payments.ts`).
- **Requirements and checklist.** The Russian bodies' requirements (`regulation/requirements.ts`), the checklist's
  rules and every check's legal basis on the EAEU Customs Code, the Treaty and Russian law (`check-law.ts`); the
  corpus lists Russia's and the EAEU's instruments and the international rules only (`law.ts` `HOME_INSTRUMENTS`).
- **Declaration.** Filed without the delivery order (`HOME.declaration`); the broker's sheet names the ДТ boxes;
  customs' consignee check reads the transport document against the importer, the declarant (ТК ЕАЭС ст. 83), by its
  ОГРН; the transit declaration replaces the GCC's first-entry declaration.
- **Companies.** ОГРН and ИНН, the register of customs representatives, the USRLE record and the decision appointing
  the head as papers; no import licence or chamber membership asked.
- **Banks and signatures.** Russian banks licensed by the Bank of Russia (`banks.ts`); Murabaha off
  (`HOME.financing`); signing named as Goskey and a qualified electronic signature (63-ФЗ), sign-in as Gosuslugi.
- **Value reference.** UN Comtrade's mirror data: what each origin reported exporting to Russia (FOB).
- **Demo data.** Russian companies, people, papers, ports, e-mails, events and messages (`seed.ts`).

To confirm with the owner or a specialist before production:

- the customs fee scale (ПП РФ № 1637 of 28.11.2024, as in force from 1 January 2026; it replaced № 342) and the import VAT rate (22 % from 2026) in `payments.ts`;
- the banks' e-mail domains in `banks.ts` (an importer's bank contact must write from one of them);
- the duty exemptions' Russian legal bases (`exemptions.ts`) and the Merchant Shipping Code's articles cited for the
  bill of lading (`parties.ts`);
- the liability cap and the platform's legal terms under Russian law;
- the Murabaha sentences in the catalogue are left in English: the feature is off in Russia.
