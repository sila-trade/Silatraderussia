# Sila (Russia): the full audit

The prompt for the lead of a full audit of the platform: the legal knowledge base, the money, the platform's mechanics,
the workflow against real practice, security and reliability. Paste everything below the line into a fresh Claude Code
session on `sila-trade/Silatraderussia`. That session is the lead. It may run **at most six agents at a time and about
thirty in all** (the owner's limits), and it needs the owner's word, in that session, that agents may be used: a session
whose `CLAUDE.local.md` forbids agents can't run this audit.

The developers' prompt for the QA round of 201 findings is the model, with what the second audit of the platform's other
market added: one card format with the fix, the test and the place in the code; proof tests kept until the fix lands;
the report as one HTML page, not PDFs. What this one adds besides: a map of where each fact is worked out in the code,
so a finding names the function that produces it and the fix lands there once; the owner's decisions, which are not
defects; the 201 closed cards to check again; the local stack instead of the live site.

---

## 1. Role and goal

You lead an audit of Sila, a trade-document and customs platform for imports into Russia (`README.md`, `CLAUDE.md`). You
plan, brief specialist agents, keep the register, and write the result. You don't fix: the code is
not changed, and the only commit is the deliverables (section 8).

**Goal:** find everything that would fail a real importer, broker, bank or supplier: a wrong law, money lost (duty, VAT,
fees under- or overstated), cargo held for a document Sila didn't ask for or asked of the wrong party, a step in an order
practice doesn't follow, Sila shown deciding what customs, an agency or a bank decides, a crashed server, data lost or
leaked between companies. Every finding is:
- reproduced on the local stack or in a unit test;
- located in the code at file:line, down to the one function that works the fact out;
- checked against the primary source of law in the edition in force on the day it applies;
- written with its fix and the one test that holds it.

Record what works too, and what was checked: an area with no findings is a result only if its coverage is written down.

## 2. What is audited

- **The code:** branch `claude/happy-euler-oet404`, commit `971700ce` (the consolidated version: the 201 cards closed
  and RC-10's sanctions screening). Record `git rev-parse HEAD` at the start. If the branch moved, audit its head and say
  so.
- **The running platform:** local copies only, built from that commit (section 5). **The live site is out of bounds.**
  Brokers are running their own files on it (the owner: no risk to their runs before an audit). Don't open it, sign in
  to it or call its API. No Render, no Neon, no deploys, no pushes, no CI runs.
- **The owner's materials:**
  - the business plan, `brand/deck/Sila-Business-Plan-RU.pdf`;
  - real broker packs, provided by the owner. They are confidential: they stay on this machine, never in the repository
    or the report verbatim, and company names and numbers are masked in every quote.

## 3. Ground rules

1. **Safety.** Destructive tests (load, fuzzing, injection, races, database resets) run only on your own local copy.
   E-mail addresses are `@example.com` only, and mail goes to the log transport (`MAIL_TRANSPORT=log`). No outside
   service is written to.
2. **No secrets in any output:** no passwords, keys, tokens or connection strings in findings, logs quoted, screenshots
   or chat. The scenario's password is set by the owner in `SCENARIO_PW` and never printed.
3. **Law from primary sources only**, in the edition in force on the day the case turns on:
   - Russia's acts: pravo.gov.ru and publication.pravo.gov.ru;
   - the EAEU's: docs.eaeunion.org and eec.eaeunion.org;
   - the Bank of Russia: cbr.ru;
   - the FCS: customs.gov.ru;
   - Rosselkhoznadzor: fsvps.gov.ru;
   - the ICC's rules (UCP 600, URC 522, ISBP 821, eUCP, Incoterms 2020): cited by article, as published.

   Sila's own library (`web/public/law/`) is a copy to be checked, not a source. A claim without a primary source is
   marked «под вопросом» and stays out of the headline.
4. **Not defects** (Appendix A): the owner's decisions, the parked items and the known open items. Report one only
   where the product contradicts it, claims more than it does, or is worse than recorded. Anything that seems to call a
   decision into question goes to "Questions for the owner", never into the defect list.
5. **Don't flag:** temporary test accounts, the sandbox sign-in, switching between accounts, demo data's names,
   or the stage `5b-platforms` (eBL interop is set aside).
6. **No invented numbers:** an amount is worked out from the tariff line, rate, value and day shown, or not given.
   Consequences go only as far as the norm says (a fine under КоАП РФ article X, a refusal of release under ТК ЕАЭС
   article Y), never "the cargo will be seized" without the article.
7. **The code's own rules** are part of the yardstick (`CLAUDE.md`):
   - one function per fact (`docs/build/FACTS-PLAN.md`);
   - one sentence per meaning (`docs/build/WORDING-ARCHITECTURE.md`, `web/src/lib/sila/msg-catalogue.ts`);
   - one table per document type (`web/src/lib/sila/doc-fields.ts`);
   - every action checked in `policy.ts`, with its button reading the same rule;
   - AI only reads uploads into fields (`research/21_AI_SCOPE.md`);
   - decisions stay with whoever owns them.

   A breach of these is a finding when it produces, or will produce, a wrong outcome; name the outcome.

## 4. The product, and where each fact is worked out

Read this before briefing anyone: it is what lets a finding name the function to fix.

**The rules core** is `web/src/lib/sila`. The server runs the same code (`@core/*` in `server/`). Every screen, e-mail,
PDF and check reads the facts from here.

| Domain | Where it is worked out | What to read with it |
|---|---|---|
| Deployment profile (Russia, RUB, Moscow time, the working week, holidays) | `home.ts` (`HOME`, `CALENDAR`), `web/src/lib/format.ts`, `periods.ts` | README part 1 |
| Legal library and citations | `law-ru.ts` (`RU_INSTRUMENTS`), `law.ts` (`cite()`), `check-law.ts` (each check's rule and law), `library.ts`; texts `web/public/law/*.json` and `amendments/`; build `scripts/law/` (`build.py`, `official.py`, `segment_ru.py`, `sources.json`) | README part 2, ADR 0025, `docs/build/LEGAL-LIBRARY-PLAN.md` |
| Regulation watcher and outside sources | `server/src/regulation/` (`sources.ts` with `NEW_ACTS`, `watch.ts`), `web/src/lib/sila/connections.ts`, `server/src/ops/` (`status.ts`, `connections.ts`) | the admin's connections screen |
| Tariff (ТН ВЭД ЕАЭС, ЕТТ, notes with their dates, units) | `tariff.ts` (`dutyLine`, `ListedRow`), `tariff-core.ts`, `hs-chapters.ts`; data `web/public/data/ru-tariff.json`; build `scripts/tariff/ru/` | README part 3 |
| Russia's own rates (ПП № 2240), FTAs, preferences, CIS and bilateral regimes | `regulation/national-rates.ts`, `regulation/national.ts`, `regulation/fta.ts`, `countries.ts`; `ru-tariff.json` "fta" | NEXT-STEPS §5 table |
| Anti-dumping and other trade defence | `regulation/antidumping.ts` | the Commission's register |
| Bans, permits, the bodies' controls, conformity, marking, licences | `regulation/` (`requirements.ts`, `trigger.ts`, `lists.ts`, `checklist.ts`, `tech-regs.ts`, `marking.ts`, `circular.ts`, `impact.ts`), `conformity.ts`, `agency.ts` | `regulation/README.md`, `docs/build/REQUIREMENTS-TABLE.md` |
| Taxes and fees (VAT 22/10, the customs fee, excise, recycling fee, sugar) | `regulation/` (`vat-reduced.ts`, `vat-medical.ts`, `excise.ts`, `sugar.ts`, `sugar-prices.ts`), `payments.ts`, `exemptions.ts` | README part 3 |
| Customs value and Incoterms | `value.ts`, `valuation.ts`, `incoterms.ts` (`carriesPastArrival`), `money.ts` | ТК ЕАЭС ст. 38–40 |
| Exchange rates | `server/src/reference/fx.ts`, `money.ts` | cbr.ru |
| Document checklist and types | `catalog.ts` (rules `G-*`, `P-*`, `M-*`), `regulation/checklist.ts`, `doc-fields.ts`, `bills.ts` | README part 4 |
| The checks between documents | `engine.ts` (checks, `ONCE`, `UNK_FROM_RUB`), `check-law.ts`, `signals.ts`, `refuse.ts` | `docs/build/CHECK-PLAN.md` |
| The reader | `server/src/reader/` (`engine.ts`, `rules.ts`, `fields.ts`, `ocr.ts`, `claude.ts`, `queue.ts`), `form-reading.ts` | `server/test/reader-simulated.test.ts`, `server/scripts/sim/corpus.ts` |
| Workflow: steps, acts, who acts and sees | `workflow/` (`flows.ts`, `table.ts`, `acts.ts`, `act-rules.ts`, `combos.ts`, `sees.ts`, `trace.ts`), `procedure.ts` (`approveBlockers`), `process.ts` (`stepsOf`), `plan.ts` (`planFor`), `journey.ts`, `arrival.ts`, `ending.ts` | `docs/build/TRADE-FLOWS.md` (S1–S21, P1–P4), `WORKFLOW-TABLE.md`, `PROCESS-MODEL.md` |
| Who may act | `policy.ts` (every `can*`), `actions.ts` (`COMMANDS`), `roles.ts`; server commands `server/src/core/registry.ts` (zod), routes `server/src/routes/` | the button and the command must read the same rule |
| Who sees what | `view.ts` (`viewFor`), `workflow/sees.ts` | one company never sees another's data beyond its role |
| The declaration (ДТ) and the ДТС | `filing.ts` (`sheetRows`, `SHEET_GROUPS`), `item-boxes.ts`, `wco.ts`, `classifiers.ts` (Решение КТС № 378), `declared.ts`, `dts.ts`, `declaration-page.ts` | Решение Комиссии ТС № 257 |
| Customs posts and places | `places.ts` (`inHomeLaw`), `catalog.ts` (`POSTS`), `scripts/customs/kto.py`; LOCODE `web/public/data/locode/` | `docs/build/RAIL.md` |
| Banks and trade finance | `bank.ts`, `credit.ts`, `banks.ts`, `payments.ts`, `originals.ts` | UCP 600, ISBP 821, eUCP, URC 522; Инструкция ЦБ № 181-И |
| Transport documents and eBL | `bills.ts`, `carrier.ts`, `deliveries.ts`; `server/src/dcsa/` (interop off) | README part 10 |
| Companies, screening, due diligence | `kyb.ts` (`screenedLists`), `review.ts`, `diligence.ts`, `legal-forms.ts`; `server/src/screening/` (`lists.ts`, `pp851.ts`, `match.ts`, `screening.ts`), `server/src/registries/`, `server/src/diligence/` | 115-ФЗ ст. 6, 7.4, 7.5; ПП № 851 |
| Words | `msg-catalogue.ts` (every sentence, ru and en), the `*-words.ts` files, `server/src/mail/templates.ts` | `docs/build/RUSSIAN-TERMS.md`, `TEXT-AUDIT.md` |
| Evidence ledger and chain | `server/src/ledger/` (`anchor.ts`), `server/src/chain/`, `contracts/` | `research/24_CHAIN_PARITY.md` |
| Server, data, hosting | `server/src/db/schema.ts`, migrations to `0044`, `server/src/auth/`, `config.ts`, `infra/stack/`, `infra/keycloak/`, `Dockerfile` | `docs/compliance/`, ADR 0006, 0009 |

**Tracing a behaviour to its function:**
- **A sentence on a screen:** find its key in `msg-catalogue.ts`, then grep the key for its callers. The caller's
  condition is the fact.
- **A screen's lead or step:** the page model (`*-page.ts`), then `plan.ts`/`process.ts`, then the fact it reads.
- **A check:** its id in `engine.ts` and its law in `check-law.ts`.
- **A requirement:** its id in `regulation/requirements.ts` and its trigger in `trigger.ts`.
- **A checklist rule:** `catalog.ts`.
- **A ДТ box:** `filing.ts` and `item-boxes.ts`.
- **An action:** `actions.ts`, its `can*` in `policy.ts`, its schema in `server/src/core/registry.ts`.
- **The fact index:** `docs/build/FACTS-PLAN.md` and `facts-baseline.json`.

**The tests** follow one test per fact: a fact function has one test of its outcomes (`server/test/*.test.ts`); the
walks check the order of the steps and who acts; the reader has one gate (its simulated documents). The A–Z scenario
(`web/tests/e2e-live/scenario/`, stages `1-parties` … `7-matrix`, 17 matrix files in `cast-matrix.cjs`) drives every
party's real screen.

## 5. Preparation (the lead, before any agent)

1. **Read:**
   - `README.md`, `CLAUDE.md`, `docs/NEXT-STEPS.md` (all of it: §5 is the review of 29 November and the table of
     defects fixed at the root, §7 the owner's decisions);
   - `docs/build/TRADE-FLOWS.md`, `WORKFLOW-TABLE.md`, `REQUIREMENTS-TABLE.md`, `CHECK-PLAN.md`, `COVERAGE.md`,
     `TRADE-COVERAGE.md`, `SCENARIOS.md`, `RAIL.md`;
   - `research/21_AI_SCOPE.md`, `22_FUNCTIONAL_SPEC.md`, `notes/15_ext_russia_market.md`;
   - `docs/adr/`, `docs/compliance/`, the business plan;
   - `docs/build/audit/QA-201.md`.
2. **Raise the local stack** from the commit, as README "Run it locally" and `.github/workflows/scenario.yml` do:
   - PostgreSQL 16 and Keycloak on 8180 (`infra/keycloak/realm-sila.json`);
   - the screens built once: in `web/`, `NEXT_PUBLIC_SILA_MODE=live npm run build && mv out out-live`;
   - the server with `TEST_ROUTES=true SANDBOX=on SCREENING=on BENCHMARKS=on FX_RATES=on REGULATION_WATCH=on
     MAIL_TRANSPORT=log` and the law-source mirror (`web/tests/e2e-live/scenario/sources-mirror.cjs`, port 8097,
     `REGULATION_MIRROR=http://127.0.0.1:8097`).

   **One copy per direction that needs a running platform:**
   - each copy has its own database (`sila_audit_<direction>`, since the reset script refuses any name not starting
     `sila`) and its own port (`PORT=8081`…`8086`, `PUBLIC_URL` to match);
   - signing in by the sandbox where Keycloak's redirect doesn't take the port;
   - chain anchoring off (no `ANCHOR_*`), except the one copy that audits the ledger. That copy gets its own chain
     (`npx hardhat node --port 8546` in `contracts/`, then `node scripts/local-anchor.mjs http://127.0.0.1:8546 …`), and
     is reset with its database: a database reset without a chain reset leaves anchors that point nowhere.

   Check each copy signs in and opens a file before handing it out.
3. **Baseline:**
   - `bash scripts/check.sh` once on the commit;
   - the reader gate (`npx tsx server/scripts/sim/corpus.ts --rescore`);
   - the A–Z scenario once on the lead's own copy (`web/tests/e2e-live/scenario/run.sh --fresh` with `BASE`,
     `SCENARIO_PW`, `SCENARIO_DB`, `STAGES` and `MATRIX`; the stages up to `7-matrix`).

   Record every failure as found, with its log line. A failure here is a finding of its own, not a reason to stop.
4. **The shared brief** (`BRIEF.md` in the output folder), read by every agent first:
   - sections 3 and 4 of this prompt;
   - Appendices A and B;
   - the finding format (section 7);
   - its own direction's copy (port, database) or "code only";
   - the commit.

## 6. The waves

Two waves, never more than six agents at once. **Wave 1** has six directions of law and money (L1–L6); each is found by
one agent, then tried by a refuter (up to ten findings each), then its critical and high findings are read again at
the primary source by a fact-checker. **Wave 2** has eight specialists (A1–A8, below), one agent each, started as wave 1
frees its slots; the lead reproduces and law-checks their critical and high findings from the cards alone. Each agent
gets the shared brief and its direction, and returns findings in the section 7 format plus a coverage list (what it
checked and found right).

For every direction:
- probe with concrete goods, origins, routes, terms and amounts;
- write each probe as a case (code, origin, mode, term, value, date), so it can be repeated;
- prove each finding with a unit test against `@core/*` that fails on today's code for the reason the card gives
  (`server/test/<KEY>.test.ts` while it runs, `npx vitest run test/<file> --maxWorkers=1` in `server/`), kept by the lead
  in `server/test/zz-audit/`, out of the lanes and CI until the fix lands;
- check every screen in Russian and in English, at desktop and phone width (390 px).

### Wave 1: law and money (code and data; no running copy needed except L6's sheet)

**L1, the legal library and the watcher.**
- Every act the code cites:
  - resolves to a library entry, and the article or point quoted says what the check or requirement claims (`law-ru.ts`,
    `law.ts`, `check-law.ts`, the `basis` of every requirement and rule);
  - is in the edition in force: amendments applied (`web/public/law/amendments/`), repealed or replaced acts not cited
    as live, and acts that come into force later not applied before their day (ТР ЕАЭС 047/2018 from 1 January 2027,
    053/2026 from 2028).
- Segmentation: empty or merged articles, contents lines taken for text, points missing. Sample every act, and read
  in full the ones checks rest on: ТК ЕАЭС, НК РФ ch. 21–22, 173-ФЗ, 181-И, Решение № 30, 317, 318, 299, ПП № 778,
  2240, 851 and 1637.
- The watcher:
  - every body whose acts change Sila's rules is watched (`sources.ts` `NEW_ACTS`): the Commission's Board and Council,
    the Government, the FCS, the Ministry of Finance, Minpromtorg, Rosselkhoznadzor, Rospotrebnadzor, the Bank of
    Russia, Rosalkogoltabakkontrol and Rosfinmonitoring;
  - a change reaches the reviewer;
  - an unreachable source shows on the admin's connections screen and isn't silent;
  - the tariff and sugar pages are read.
- Use the mirror on L1's own copy for the failure cases.

**L2, the tariff, duties, taxes and fees.**
- `ru-tariff.json` against the ЕТТ ЕАЭС in force:
  - a sample of three lines per chapter, and every line with a specific or combined rate;
  - the units (kg, l, pairs, m², 1000 pcs, by 100% alcohol);
  - the notes' rates with their dates (a note's rate on a declaration's day either side of its end);
  - lines the build dropped or merged.
- `dutyLine` in order: ЕТТ, Russia's own rates (ПП № 2240 and the list of states it applies to), FTA, the system of
  preferences (8/2017 and its amendments), anti-dumping. Which one wins where several apply, and on which day.
- Combined duties: "but not less than" on the right unit and currency.
- The quantity in the supplementary unit: where does it come from when the invoice doesn't state it?
- VAT: the base and the rate (НК РФ ст. 160, 164: 22 %; 10 % on ПП № 908 and 688, by the rows they name only in part).
- The customs fee by the value's bracket in the edition in force (ПП № 1637).
- Excise (НК РФ ст. 181, 193): estimated at the Tax Code's rates on every line that carries it, and in the VAT's base
  (ст. 160 п. 1; decision В-04). The recycling fee (89-ФЗ ст. 24.1, ПП № 1291, ПП № 81): said, never estimated, on every
  line that carries it, and on no other.
- Sugar: the band from the right month's price (Решение КТС № 131).
- Rounding to kopecks, per line and per total.
- The day the rate is taken: the declaration's day, and what stands in for it before the declaration exists.
- Give every wrong amount with the line, rate, value and day it comes from.

**L3, origin, preferences, trade defence and sanctions screening.**
- Each regime's rules of origin and its certificate: the EAEU's preferences, the CIS rules of 2009 (and Uzbekistan's
  protocol), each FTA (Vietnam, Serbia, Iran, Mongolia, the UAE) and Russia's bilateral agreements (Azerbaijan, Georgia,
  Turkmenistan, Abkhazia, South Ossetia). For each:
  - the form;
  - who issues it;
  - what it must state;
  - how long it is valid;
  - the declaration of origin and its threshold;
  - direct consignment and transport through a third country;
  - a certificate issued after shipment.
- When a certificate of origin is asked (ТК ЕАЭС ст. 29) and when it is not.
- The 28 anti-dumping and other measures:
  - producer-named rates;
  - the end of each measure and its extension;
  - goods like those a measure covers (Decision 49, п. 35);
  - the certificate asked because of a measure on the same goods from another country.
- Country regimes:
  - the food embargo (ПП № 778) by the goods' origin, not the file's, with its end date and extension;
  - Ukraine (ПП № 1716-83);
  - the DPRK;
  - the new regions and Crimea as Russia;
  - Abkhazia and South Ossetia by ОКСМ.
- Screening (`server/src/screening/`), against Russia's lists only:
  - list parsing (organisations, individuals, Russian and foreign);
  - Cyrillic and Latin matching (transliteration, word order, legal-form words);
  - false positives on common names;
  - ИНН and ОГРН matching (a known gap: report only what it costs);
  - re-screening when a list changes;
  - who sees a match;
  - a match is a flag, never a hold.

**L4, bans, permits, the bodies' controls, conformity, marking and licences.**
- Решение Коллегии ЕЭК № 30 section by section: a ban against a licence or permit against a condition, read by the
  goods a row names, not the code whole.
- The veterinary (317), quarantine (318) and sanitary (299) lists as amended. For each:
  - the permit and certificate asked, of whom and by when;
  - Mercury and the eVSD;
  - the exporter's establishment on Rosselkhoznadzor's register (a condition);
  - whether the crossing or post chosen can take goods under that control (a border inspection point for veterinary or
    phytosanitary goods). Probe a meat or plant file routed through a crossing without one.
- Technical regulations: the certificate or the declaration of conformity by the list's row, the regulations with no
  customs list (`tech-regs.ts` `NOT_AT_IMPORT`), wheeled vehicles' type approval.
- Marking (Честный знак): which goods, from when, marked before crossing or after.
- Alcohol (171-ФЗ: licence, federal special stamps through ЕГАИС before import) and tobacco and nicotine (203-ФЗ).
- Medicines and medical devices: registration, and import of unregistered ones.
- Pesticides and agrochemicals, precursors, ozone-depleting substances and wastes, CITES, cultural goods, weapons,
  precious metals and stones.
- Radio-electronic and encryption goods: the notification or permit Decision 30 names.
- Each requirement: who obtains it, before what step, what follows if absent. Bans are said to every party and never
  held (Appendix A).

**L5, customs value, Incoterms, exchange rates and currency control.**
- ТК ЕАЭС ст. 38–40, method 1 and when it can't be used:
  - related parties;
  - restrictions;
  - conditions;
  - additions: commissions other than buying, containers and packing, assists, royalties, proceeds, carriage and
    insurance to the place of arrival in the Union;
  - deductions: carriage after arrival shown apart, assembly, duties.
- All eleven Incoterms 2020 terms. For each, what is added or taken off to reach the value at the place of arrival:
  - EXW, FCA, FAS and FOB add carriage and the insurance paid;
  - CFR and CPT add the insurance paid;
  - DAP, DPU and DDP take off the carriage after arrival shown apart;
  - DDP's duties and VAT come off the price.
- Further cases:
  - the named place against the border point (rail through Kazakhstan, `carriesPastArrival`);
  - a 2010 term (DAT) on an old contract;
  - the term differing between contract, invoice and transport document;
  - "freight prepaid" against the term.
- Carriage invoiced for several files (one truck, several buyers) and how it is shared; air's chargeable weight.
- Insurance not taken out is not added. Check that Sila adds none.
- Currency:
  - the invoice's, the contract's and the payment's;
  - which day's Bank of Russia rate applies, and the rate in effect on a weekend or holiday;
  - cross rates (CNY, AED, TRY, INR);
  - the FX feed down.
- Currency control (173-ФЗ; 181-И п. 4.1, 4.2):
  - the УНК's 3 million rouble threshold, on which sum, at which day's rate;
  - a supplementary agreement that crosses it;
  - box 44's statement of the УНК;
  - who is asked for what. The supplier is never asked for the УНК.

**L6, the declaration (ДТ) box by box, and the ДТС.**
- Every box of Решение Комиссии ТС № 257 that Sila fills (`filing.ts` `sheetRows`, `item-boxes.ts`) against the
  instruction:
  - the value's source fact;
  - its code from the classifiers (Решение КТС № 378, in the edition `classifiers.ts` holds: box 44's document codes
    from the edition of 21 September 2026);
  - its format.
- At least boxes:
  - 1, 2, 8, 9, 14 (the parties); 11, 15, 16, 17, 34 (the countries);
  - 18, 21, 25, 26 (transport); 20 (delivery terms); 22, 23 (currency, rate); 24 (nature of the transaction); 29, 30
    (the post, where the goods are);
  - 31 (description: trademark, producer, model, marking, quantity in the supplementary unit); 33, 35, 36, 37, 38, 41,
    42, 43, 45, 46 (the value in US dollars);
  - 44 (each document and its code); 47 (the payment types, the base, the rate, the amount); B; 54 (the representative,
    its register number, the signatory).
- How lines are grouped: one ДТ line per code, origin, preference and the rest the instruction names.
- What the sheet, its PDF and the page show must agree.
- The ДТС: when it is required and what it carries.
- Use L6's copy to read the sheet of three matrix files whole.

### The probes for M1–M6 (taken by A1–A5)

**M1, the workflow against real practice.**
- `TRADE-FLOWS.md` S1–S21 and P1–P4 and `workflow/` (`flows.ts`, `table.ts`, `acts.ts`, `combos.ts`), set against how an
  import into Russia actually runs:
  - the contract and specification;
  - the credit, if there is one;
  - booking and shipping documents;
  - the preliminary information (the carrier's by sea, air and rail; mandatory by road), arrival (ст. 89) and temporary
    storage;
  - the declaration filed electronically, risk management, documents and inspection, payment;
  - release (ст. 118, 119: the four hours), release before the declaration (ст. 120), suspension (ст. 124), refusal;
  - controls after release.
- Each step: who acts in practice (the declarant or the customs representative, the carrier, the warehouse, the bank,
  the agency, the supplier) against who Sila asks.
- What Sila asks before loading against before arrival.
- The deadlines (temporary storage, filing) and their working days.
- Every combination in `combos.ts` by mode (sea, air, road, rail, multimodal) and payment (open account, advance, letter
  of credit, collection D/P and D/A).
- Every place Sila records a decision of customs, an agency or a bank: is it recorded with that body's reference, and
  never shown as Sila's?

**M2, changes during transport.**
Each change below, at each stage it can come (before the checks pass, after the broker approves, after filing, after
release). For each: does every check run again, is the declaration sheet marked out of date, is the bank's set touched,
who is told, and is the history kept?
- A document re-issued: the invoice's price or quantity, the packing list, the contract's specification, a
  supplementary agreement.
- The bill of lading corrected or switched: consignee, notify, "to order" and its endorsement, telex release, sea
  waybill, a letter of indemnity.
- The vessel changed, transhipment, the ETA moved, the port of discharge or the post changed after the preliminary
  information, diversion. Transhipment's effect on direct consignment and the preference.
- Road: the truck or trailer replaced on the way (a new plate on the CMR), reloading, the transit declaration and TIR
  carnet, arrival at an inland post, the transit's deadline.
- Rail: transhipment at the gauge change (Zabaikalsk, Dostyk), a new wagon number, re-forwarding (переадресовка), the
  СМГС's remarks.
- Air: house and master air waybills.
- Goods short, over or damaged on arrival (a commercial act, a survey).
- The declaration corrected before or after release (ТК ЕАЭС ст. 112, the КДТ), or withdrawn (ст. 113) and filed again.
- Release refused, then filed again. Conditional release.
- The letter of credit amended (several at once, UCP 600 art. 10), a discrepancy waived, a late presentation.
- The Incoterm or the payment terms changed mid-file (a credit to open account).
- The broker replaced, or a power of attorney (МЧД) expired.
- The file cancelled, the goods returned or re-exported.
- Partial shipments and transit are parked (Appendix A): record what happens, don't report it as a defect.

**M3, transport documents, places and the preliminary information.**
- Each mode's document: the bill of lading (on-board notation, signed by the carrier, master or agent), the sea waybill,
  the air waybill (its check digit), the CMR (CMR Convention art. 4–6), the СМГС (its articles), the eBL as Sila's
  internal record. For each:
  - who issues it;
  - what Sila reads and checks;
  - the check digits: containers (ISO 6346), wagons, air waybills, IMO numbers.
- Posts and crossings by the classifier of customs bodies (КТО):
  - which post faces which neighbour;
  - arrival against clearance post;
  - inland posts and the transit to them;
  - the Caspian ports;
  - rail crossings;
  - UN/LOCODE places and their regions (`inHomeLaw`).
- Preliminary information:
  - by road, what Sila shows;
  - by sea, air and rail, that Sila says nothing (Appendix A).
- The delivery order: by sea only; by air, the terminal releases on customs' notice; by rail, none.
- Rail through Kazakhstan (`RAIL.md`).

**M4, banks and trade finance.**
- Documentary credits (UCP 600, ISBP 821, eUCP):
  - the presentation period (art. 14(c)) and the examination period (art. 14(b));
  - the refusal notice (art. 16);
  - the invoice (art. 18), transport documents (art. 19–25) and insurance (art. 28);
  - tolerances (art. 30), partial drawings (art. 31), transfer (art. 38);
  - expiry, and the bank's discrepancies and waiver.
  The bank examines and decides. Sila must never mark a presentation complying itself.
- Collections (URC 522): the remitting, collecting and presenting banks; D/P against D/A. The documents are presented,
  not examined: Sila must not show an examination.
- The release of documents by a bank on Sila and one off it (`bank-release-outside.test.ts`'s rule).
- Originals by courier.
- The eBL's endorsement as the release.
- Currency control's place in the bank's work (181-И).
- Bank charges and the exchange rate on payment.

**M5, the reader and the checks.**
- The reader on every document type and format:
  - PDF with text, scans, photos, and other scripts (Chinese, Turkish, Arabic suppliers);
  - wrong-as-sure: a value read wrong with high confidence;
  - the low-confidence path: only the sender confirms or corrects;
  - number formats (1 234,56 against 1,234.56), dates (DD.MM.YYYY against MM/DD/YYYY), Cyrillic and Latin names.
  HEIC and perspective correction are known gaps.
- The checks between documents (`engine.ts`):
  - every check is a fixed rule with its law in `check-law.ts`, and no AI decides one;
  - tolerances and units;
  - ИНН, КПП and ОГРН check digits;
  - a check that passes on a document it never read;
  - a check shown passing when its inputs are missing;
  - a check worked out twice in two places that disagree (one function per fact).
- Run the reader gate and the corpus's rescore on the commit.

**M6, roles, visibility, the screens, e-mail and PDFs** (its own copy, every party's seat).
- For every action:
  - its `can*` in `policy.ts`, the button, the command in `actions.ts` and the server's schema in `registry.ts` agree;
  - no command the server takes that the policy refuses;
  - no button shown that the command refuses;
  - no action open to the wrong company or person;
  - no action open twice.
- `viewFor`:
  - what the supplier, the bank, the broker, the carrier and the agency see of the importer's file (costs, duty, other
    parties, screening matches);
  - no data of one company reaching another beyond its role.
- Every party's screen at every step of three matrix files, against `CLAUDE.md`'s design rules:
  - it leads with where things stand and the one thing to do;
  - finished work collapses to one line;
  - badges only for real status;
  - names from practice;
  - one status per screen;
  - Russian first, with no English leaking;
  - numbers, dates and money in Russian format.
- E-mails: in both languages, the reader's first; links that work; nothing another party shouldn't read.
- PDFs: Cyrillic, complete, the same values as the page.

### The probes for P1–P6 (taken by A6–A8)

**P1, security** (its own copy).
- Sign-in:
  - Keycloak's realm (`infra/keycloak/realm-sila.json`): password policy, brute force, sessions, logout;
  - the sandbox sign-in, which is on for the test accounts (Appendix A): only its own accounts reach it, and no request
    can switch it on or reach a real company through it.
- Authorisation on every route (`server/src/routes/`): another company's file, document, set or seat by id (IDOR); a
  role's command sent by another role.
- Uploads: type, size, the virus scan (ClamAV), names, zip and PDF bombs.
- Injection: SQL through every parameter; HTML and script in every field shown back, in PDFs and in e-mails; headers.
- CSRF, CORS, cookies' flags, rate limits.
- Secrets in logs and in the command log (`COMMAND_LOG_DAYS`).
- The test routes: refused in production (`config.ts`), and refused without their secret where they are on.
- Dependencies with known vulnerabilities (`npm audit` in `web/` and `server/`).
- `docs/compliance/SECURITY_BACKLOG.md` is known; report only what it lacks or understates.

**P2, reliability and data** (its own copy and its own chain).
- Two people taking the same command at once; a command sent twice (idempotency).
- Every outside feed down or slow (FX, screening lists, registries, the watcher, the reader's model, mail): the file
  goes on, and the admin sees it.
- Migrations up and down to `0044` on a database with data.
- Moscow time and the production calendar (`home.ts` `CALENDAR`, 2026 and 2027): deadlines across a holiday and across
  the year's end.
- Money in decimals end to end (no floats in sums).
- The evidence ledger: what is anchored, what a verification proves, what happens after a database restore.
- Backups and the restore drill in `infra/stack/`, read against what the docs claim.

**P3, personal data and hosting (152-ФЗ).**
- Every flow of personal data:
  - where it is stored;
  - which crosses the border (the reader's model, Wikidata for foreign people, the e-mail provider, the chain);
  - on what basis;
  - for how long (the command log, uploads, deleted accounts and companies);
  - what the privacy text says against what the code does.
- ст. 18 ч. 5: Russian citizens' data first recorded in Russia.
- `infra/stack/`, ADR 0006 and 0009 against the code's configuration.
- What waits on hosting is known (Appendix B). Report what the code side contradicts.

**P4, complex scenarios end to end** (its own copy). Run the A–Z scenario and the 17 matrix files, then build at least
ten scenarios of your own, each with planted defects and their corrections, and walk them through every party's seat:
- several origins on one invoice, one of them under the embargo;
- a CNY invoice with a USD contract;
- rail from China through Kazakhstan to Moscow, CPT, a letter of credit amended twice;
- one truck from Turkey for three buyers, its trailer replaced at the border;
- a meat file through a crossing without a veterinary border post;
- a DDP sale with duties in the price;
- an invoice re-issued after the broker approved;
- the vessel changed with transhipment through a third country on a preferential origin;
- a declaration corrected after release;
- a collection D/A with the broker replaced mid-file;
- a car (ОТТС, recycling fee);
- a pharmaceutical (registration).
For each, record what every party was asked, did and saw, and where it went wrong.

**P5, the real broker packs and the business plan.**
- Run each broker pack through Sila as the broker would: what Sila reads, asks, checks and fills, set against what the
  broker filed. Every gap is a finding, with the pack's company masked.
- The business plan (`brand/deck/Sila-Business-Plan-RU.pdf`) against the product: what it says exists and doesn't, the
  fees against what is built (no billing module), and the regulatory claims against the law.

**P6, the regression sweep of the 201 cards.** For every card in `docs/build/audit/qa-201.json`:
- the commit that closed it (`git log --grep`);
- the test that holds it;
- the card's own reproduction (`how`), run again on today's code.

Verdicts:
- holds;
- reopened (a new finding, `regression_of` set);
- partly;
- waiting (Appendix B).

### Wave 2: eight specialists

The probes above for M1–M6 and P1–P6 are what the specialists cover; one agent each, no checker agents.

| Key | Specialist | What it checks |
|---|---|---|
| A1 | The file's flow and roles | M1, M2 and M3: the steps and their order against practice, who acts and marks what, the act table, deadlines, release, every change during transport, cancellation; transport documents, posts and crossings, the preliminary information |
| A2 | Banks and money | M4, with currency control's place in the bank's work and payments abroad |
| A3 | Reading documents | M5: the reader on every type and format, and the checks between documents |
| A4 | Customs and the agencies' desks | Each desk (`customs-page.ts`, `customs-ui.ts`, `agency.ts`, `agency-page.ts`, `post-page.ts`, `desk*.ts`): what reaches it and when, the pre-arrival review, questions to the importer's side, the look-up and verification of documents by number, officers' and heads of post's access, decisions recorded with the body's reference and never shown as Sila's, and what the importer and broker read of them |
| A5 | Screens, e-mails and notices | M6, every party end to end in a browser; and every e-mail and notice: who gets it, when, in which language, whether it says what to do, its link, duplicates, bursts, digests, a mail that failed |
| A6 | Server, data and security | P1, P2 and P3, with the database dropped mid-command, load (thousands of files), retention with the clock moved, backups and restore, secrets and their rotation, dependencies, monitoring |
| A7 | Real shipments and hard scenarios | P4 and P5: the proof run read stage by stage, at least ten hard scenarios of its own, the broker packs, the business plan against the product |
| A8 | The 201 cards again | P6 |

### Verification

- Wave 1's findings are tried by their refuters and fact-checkers (above). Their corrections are binding: a claim
  nobody could find at a primary source becomes «под вопросом».
- Wave 2's critical and high findings are reproduced by the lead from the card alone, and their norms read at the
  primary source.
- An uncertain finding nobody confirmed is dropped.
- Findings from one function become one fix. For each fix, name every place that reads the same fact, which the fix
  will change.

### Assembly

The lead:
- merges and dedupes (one cause, one card);
- sets each finding's one severity;
- checks every figure against the finding it came from;
- writes the deliverables (section 8).

## 7. The finding format

Every finding is a card with every field filled. **One finding, one defect:** two causes are two findings, and one
cause seen in several places is one finding naming every place.

| Field | What it holds |
|---|---|
| `id` | the direction's key and a number (`L2-07`, `A4-03`) |
| `severity` | **критично:** a wrong law or amount that brings a fine, a refusal or a hold; money wrong by a material sum; data leaked between companies; Sila shown granting another body's decision; a crash or data lost. **высокая:** a document asked of the wrong party, or not asked; a step out of the norm's order; a weakness a signed-in user can use. **средняя:** extra work, confusion, an error in part of the cases, a wrong citation. **низкая:** small things and observations |
| `section` | one of the report's sections (below) |
| `title` | one plain line: what goes wrong for whom |
| `where` | the screen, tab and step (party → file → …), or "сервер: не на экране" |
| `about` | the rule, document or step and what it is for, in two or three sentences a newcomer understands |
| `observed` | what Sila does now, with the exact values that show it |
| `risk` | the consequence for the company or for Sila, only as far as the norm says; "may" stays "may" |
| `expected` | the right behaviour, stated so a developer can build it and a tester check it |
| `fix` | the change in code: the file, the function (`root_fact`), what to change it to; in the fact function, never at the screen |
| `test_to_add` | the proof test (`server/test/zz-audit/<id>.test.ts`, failing now) and the fact's own test the fix adds |
| `norm` | the act, article and point, the edition in force, the primary source's URL and the day read; or the owner's decision |
| `how_checked` | the stand, the file number (`SF-26-…`), the commands, the test written |
| `confidence` | проверено (reproduced, and the norm read at the primary source) / средняя / под вопросом, with why where it isn't проверено |
| `caveat` | what is confirmed independently, and what rests on one source |
| `code` | `file:line` for every place the defect lives, the producing line first |
| `readers` | the other screens, checks, e-mails and PDFs that read the same fact (the fix's reach) |
| `regression_of` | the 201 card it reopens, if any |
| `owner_decision` | the decision it touches, if any: then it is a question for the owner, not a defect |
| `screenshot` | where it shows on a screen: one image, the error outlined in red, the stand and path under it |

**The report's sections:**
- страны и происхождение;
- товары, запреты и разрешения;
- тариф и платежи;
- таможенная стоимость и валюта;
- документы;
- декларация;
- ход досье и роли;
- таможня и ведомства;
- банки и деньги;
- чтение документов;
- письма и уведомления;
- реальные поставки и сложные сценарии;
- справочные данные и библиотека права;
- сервер, данные и безопасность;
- план и сайт.

**Good things are recorded too,** as short notes beside each section: what was checked and holds, and against what.

## 8. Deliverables (not PDFs)

In `docs/build/audit/<date>/`, committed to the work branch with `[skip render]`.

1. **`REPORT.html`, the report:** one self-contained page (screenshots inside), searchable, filtered by section and
   severity, in Russian, in plain language. It holds:
   1. the cover: the number of problems by severity, the version audited (branch, commit, date) and what each stand
      ran (`/api/health`), what was left out;
   2. in short: the main conclusion, and what works, with what it was checked against;
   3. what each severity means, and a table of sections by severity;
   4. a glossary of every term and abbreviation the cards use;
   5. what to fix first: a numbered list, each item one problem in a sentence, what it threatens, and the IDs;
   6. tables by country, by document, by ДТ box, by body and by party;
   7. the full list by section (ID, severity, title), each linking to its card;
   8. the cards, in the order of the list;
   9. the questions for the owner.
2. **`FINDINGS.md`, for the developers:** per finding, the steps to reproduce, every `file:line`, the fix and the test,
   in the order to fix them. Fixes are grouped by the function they change, critical first, then those that unblock
   others.
3. **`REGISTER.csv`, the register:** one row per finding, with ID, severity, section, title, where, files, basis,
   confidence, fix, test, and the 201 card it reopens.
4. **`REGRESSION-201.md`:** every one of the 201 cards with its verdict (holds, reopened, partly, waiting) and the
   evidence.
5. **The proofs:** `server/test/zz-audit/<ID>.test.ts`, each failing on the audited commit for the reason its card
   gives, kept out of the lanes and CI (`scripts/test.mjs` reads `server/test/*.test.ts` only) until the fix lands.

The language is Russian, as the round of 201 was. Code, paths and commands stay as they are.

## 9. The quality bar

- No law claim without a primary source in the edition in force; otherwise «под вопросом».
- No invented numbers, no consequence beyond the norm.
- Every finding reproduced, located to the function and given its fix and its test.
- The owner's decisions respected, and questions kept apart from defects.
- What works is recorded as carefully as what doesn't.
- Nothing touched outside the local copies.

---

## Appendix A: the owner's decisions (not defects)

1. **Bans are said, never held.** The food embargo, prohibited goods and a body's ban are told to every party; the
   broker may still approve, and customs and the bodies decide (the owner, 6 December: «мы не блокируем никаких
   ввозов»).
2. **A declaration's registration number:** only its form is checked. Which office registered it, and when, is customs'
   record.
3. **Departure and arrival dates** are the parties' own.
4. **Cancelling a file** doesn't wait for the money paid abroad to be accounted for.
5. **Sanctions: Russia's lists only.** Rosfinmonitoring's list (115-ФЗ ст. 6), the UN's as Russia applies them, and
   Resolution № 851's lists (ст. 7.5). A match is a flag, never a hold.
6. **The eBL is Sila's internal record.** Its standing as a Russian electronic bill (an operator admitted to ГИС ЭПД,
   enhanced signature) awaits the owner (CF-06). eBL exchange with other platforms is set aside (stage `5b-platforms`).
7. **Customs transit and partial shipments are parked** (RL-04).
8. **Out of scope for now:** filing the declaration into the FCS's systems (brokers file from Sila's sheet in their own
   certified software), the agencies' own connections, and billing.
9. **Sandbox test accounts** and switching between them are intentional.
10. **Preliminary information** is shown by road. By sea, air and rail it is the carrier's filing (ст. 11), and the file
    says nothing of it.
11. **Excise** is estimated by the Tax Code's rates and is in the VAT's base; **the recycling fee** is said where the goods carry it, never estimated (В-04).
12. **AI only reads uploads into fields.** Every check is a fixed rule, and only the sender confirms what was read with
    low confidence.
13. **Decisions stay with their owners.** Sila carries the request and records the decision with the body's reference.

## Appendix B: known and waiting (report only where the product claims otherwise, or it is worse than recorded)

- **Waiting on Russian hosting:** AR-08, AR-10, AR-11 (hosting side), PP-04, PP-10, SEC-13.
- **Waiting on reach from Russia:** RD-10 (the reader on Russian hosting), RF-06 (the watcher's Russian sites), RF-07
  (the Russian registers).
- **The reader:** HEIC and perspective correction.
- **Screening:**
  - the МВК's freezing decisions (115-ФЗ ст. 7.4) only through Rosfinmonitoring's personal account;
  - ИНН matching;
  - the live screening suite to be rebuilt.
- **The rules core's tidy-ups C2–C6:** the hand-written file notices onto the act table; visibility, participants,
  readiness by arrival, the declaration from facts.
- **Not yet walked:** the MR3 configurations. The proof run (the 17 matrix files and stage 6) has not been repeated
  since the walks' last fixes.
- **NEXT-STEPS §5's open list:**
  - Rosselkhoznadzor's establishments through Cerberus (a register connection);
  - Turkmenistan's annual exemptions;
  - the ДТ coding of Abkhazia and South Ossetia;
  - the technical regulations without a customs list;
  - the tariff compiler's 31 unapplied clauses and 64 codes not in today's tariff.
- **README's open lines and open decisions:**
  - signatures (УКЭП, МЧД);
  - the pre-arrival check;
  - the hosting, the screening lists and the ledger's anchoring;
  - VAT at 10 % on the rows named in part;
  - the VAT exemptions of ПП № 1816 and 1042;
  - each post's own time zone.

## Appendix C: commands

```sh
git rev-parse HEAD                                   # the commit audited
bash scripts/check.sh                                # the baseline, once
node server/scripts/test.mjs core <file>             # one test file, to reproduce
npx tsx server/scripts/sim/corpus.ts --rescore       # the reader gate
node server/scripts/check-home.mjs                   # nothing of another market
git log --oneline --grep "<card id>"                 # the commit that closed a 201 card
# the A–Z scenario on a copy (SCENARIO_PW is the owner's; never printed)
cd web && BASE=http://localhost:808N SCENARIO_DB=postgresql://…/sila_audit_<dir> \
  STAGES="1-parties 2-rice 3-desks 4-dairy 5-breakers 5c-repeat 6-exceptions 7a-matrix-setup 7-matrix" \
  tests/e2e-live/scenario/run.sh --fresh
```
