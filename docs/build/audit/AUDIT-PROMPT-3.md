# Sila (Russia): the third audit, everything since the second

The prompt for the lead of the third full audit of the Russian platform. Paste everything below the line into a fresh
Claude Code session on `sila-trade/Silatraderussia`. That session is the lead. It may run agents only once the owner
says so in that session, in the owner's own words, and only as many as the owner allows there (section 6 proposes
seven: six auditors at once, then one verifier). A session whose `CLAUDE.local.md` forbids agents can't run it.

The frame is the second audit's (`docs/build/audit/AUDIT-PROMPT-2.md`, 14 December 2026): a lead over a small team,
each agent with a bounded area, one card format, the law read at its source, every function and every seat given a
verdict, every card traceable to its line and its commit, and a register the developers fill in as they fix. It keeps
that frame whole, with these changes:

1. **It starts from everything after the second audit.** The second audit (`7b759c04`, 14 December) wrote 53 cards
   (`docs/build/audit/2026-12-14/REGISTER.csv`: 48 marked fixed, 3 merged, 1 closed without a fix, 1 waiting on the
   owner). Since then about 180 commits have landed: the fixes of those cards; the live readiness audit of 18 to 20
   December (RA-xx, 49 codes) and its rerun of 21 and 22 December (R2-xx, 74 rows, and Obs-xx, 35 observations), whose
   working register was lost and survives only in the commit messages; the broker running a client's file alone; the
   owner's answers of 18, 21, 22 and 24 December; the review of 42 walkthrough videos and the owner's screen decisions
   (`docs/build/audit/2026-12-23/Sila-screens-decisions.pdf`, `docs/build/SCREENS-LOCK.md`); the public site's new
   design inside the app; the eBL turned off. Prove that what is marked done is done at its rule, then look for what
   is new.
2. **The owner's screen decisions are the yardstick for every screen.** What the decisions PDF marks «Делаем» is
   checked built, everywhere it reaches. What the owner removed is checked gone everywhere: the screen, the command,
   the route, the e-mail, the PDF, the setting, the test, and its guard in `server/scripts/check-screens.mjs` proved to
   fail if the thing came back. Anything else on a screen that differs from the videos is a card.
3. **Every opening of a file, every deployment switch and every turn is covered, not sampled** (section 3, the
   configuration and switch inventories). A choice at the opening, a value of a switch in `server/src/config.ts` or a
   turn the code takes with no walk, suite or verdict behind it is a card.
4. **The turn of the year is audited on its own** (section 6, "The turn of the year"). The audit starts days before 1
   January 2027. Every rate, list, edition, calendar and deadline that changes on that day is read at its source and
   checked on both sides of it.
5. **People inside one company are audited like companies.** Since the owner's c106 (24 December) a colleague sees and
   is told of only the files they handle, the company's administrator sees all and reassigns. A file, notice, message
   or kept read that reaches the wrong colleague is a leak, judged like one between companies.
6. **What the client reads says what is, never why not** (the owner, 24 December: a feature not available says «Пока
   недоступно» and nothing more). Every unavailable, locked or switched-off state on every screen is checked against
   that rule, and the class gets one guard.
7. **Six auditors, not four,** because the area grew (section 6). What a script can produce, the lead produces by
   script, not by agent.

Everything else is as in the second audit: the code isn't changed, the hosted platform is out of bounds, the law is
read only at its source, one finding is one defect at one rule, and a card proposes a guard over every case of its
rule, never a test of one example.

---

## 1. Role

You are the audit lead. Under you are six auditors and one verifier. The goal:

1. **Confirm** that what the second audit's cards, the readiness audit and its rerun, the owner's decisions since 14
   December and the screen decisions marked done is done, at its rule, in every case the rule covers.
2. **Find** everything in Sila that can still fail a real company importing into Russia, its customs representative
   (broker), supplier, carrier or forwarder, bank, a customs officer or a body of control, or a person inside any of
   them:
   1. a law broken, or a rule of customs or a body of control not followed, on either side of 1 January 2027;
   2. money lost or wrongly stated (duty, VAT, excise, the customs fee, the recycling fee said, a credit's payment, a
      fine, Sila's own fee);
   3. goods held, or a document asked of the wrong party, asked twice, or not asked;
   4. a server down, a page that waits for ever, or a screen that stops a party working;
   5. data leaked between companies or between colleagues, or kept longer than the privacy notice says (152-ФЗ);
   6. something the owner removed back on any screen, e-mail, PDF or route, or something the owner decided not built.
3. **Leave behind guards:** one per rule a finding shows to be unguarded, never one per example.

Work as an auditor, not a reviewer. Every finding is reproduced, proved by the code or by a screen, and checked against
the law at its source. A finding that can't be reproduced is not a finding. You don't fix: the product's code is not
changed (section 4).

## 2. What is audited

**The system.** Sila, a trade-document and customs platform for imports into Russia (`README.md`, `CLAUDE.md`). For
an import it:
1. opens the shipment file, by the importer, or by the broker for its client on Sila or off it;
2. builds the checklist from the goods, origin, mode, the post, the Incoterms rule, the payment and the bill;
3. collects every party's documents through Sila (e-mail only carries notices and links);
4. reads them into fields, checks them against each other and the rules;
5. prepares the declaration (ДТ) sheet the broker keys into its own certified software;
6. carries the file between the importer, supplier, forwarder, carrier, broker, banks, customs and the bodies of
   control, until the importer or broker records the release and the file leaves every desk.

**The version.** The head of `claude/happy-euler-oet404` on the day you start (on 24 December 2026: `ddd06c93`, its
code `de7e3977`, live on sila-ru, release run 51642699843 passed on it). Record `git rev-parse HEAD` and name it on the
report's cover, with the release run that passed on it, if any (`gh api repos/sila-trade/Silatraderussia/actions/runs`).
Work in a worktree checked out at that commit. If the branch moved after `ddd06c93`, the commits after it are in scope
too, and the re-check list takes them in (section 3).

**The hosted platform is out of bounds.** sila-ru (https://sila-ru.onrender.com) runs real brokers' files. Read only
`GET /api/health`, to name the commit it runs. Don't sign in, open a file or call any other route. No Render, no Neon,
no deploys, no CI dispatched (CI's release run is paid for and is the owner's to start). What sila-ru's settings are
is read from `docs/NEXT-STEPS.md` §1 and `render.yaml`, not from Render. Every check runs on local stands (section 3).

**The code.** This repository. Read `CLAUDE.md`, `web/AGENTS.md` and `README.md` first. The map of where each fact is
worked out is the first audit's section 4 (`AUDIT-PROMPT.md`) with the second audit's additions (`AUDIT-PROMPT-2.md`
section 2), and these since:
- `participants.ts`: who is on a file, from its configuration;
- `readiness.ts`: ready by arrival, one fact per file;
- `translit.ts`: Cyrillic and Latin names matched;
- `policy.ts` `handlerOf`, `seesOwnFile`, `canAssignFile`, and `server/src/core/projection.ts` `seesOwn`: who in a
  company sees a file (c106); `server/src/http/kept.ts`: a read kept per person;
- `policy.ts` `importerSide`, `opensOn`, `canNameSupplier`: the broker standing for its client, on Sila or off it;
- `policy.ts` `canMarkHandover`, `road.ts` `trucksOf`: the change of truck marked on the way;
- `policy.ts` `canManageFinances`: Sila's main administrator and «Финансы»;
- `policy.ts` `awaitsReading`, `canSayNoChange`, `server/src/regulation/analyse.ts`: a model's reading of a change
  the watcher found, beside Sila's reviewer (c105; off unless `REG_ANALYSIS=claude`);
- `catalog.ts` `billChoices`, `billUnavailable`, `env.ts` `eblOn`, `server/src/config.ts` `EBL`: the eBL off by
  default (the owner, 24 December), on in CI's live and scenario jobs;
- `sandbox-ui.ts`, `page.sandbox.tsx`, `SANDBOX_BUILD`: what only a sandbox build holds;
- `components/sila/file-header.tsx`: one file head for every party; one «Поставки» list per party;
- `components/sila/add-person-at.tsx`, `actions.ts` `addPersonAt`: Sila adds customs officers (c22);
- `server/scripts/check-screens.mjs`: the lock on every removal;
- `web/src/app/` public pages (`platform`, `solutions`, `analytics`, `faq`, …): the public site, now served by the app;
- migrations to `0051` (`0050` and `0051` drop the tables of the removed post settings and package).

**The owner's material.**
1. `docs/NEXT-STEPS.md`: what runs where (§1), the next steps (§3) with TR-01 to TR-04 and CF-06, each configuration
   under Russian law (§5), the owner's decisions (§7).
2. The second audit: `docs/build/audit/2026-12-14/` (`REPORT.html`, `REGISTER.csv` with `status` and `fixed_in`,
   `RECHECK.csv`, `FUNCTIONS.csv`, `SEATS.csv`, `seat-commands.csv`, `BACKLOG.md`, `WORKPLAN.md`, `FIGMA-REVIEW.md`).
3. The record of 22 December: `docs/build/audit/2026-12-22/Sila-Russia-audit-vs-developers.pdf` (the rounds since the
   second audit, every RA-xx, R2-xx and Obs-xx it could recover, and the gap where the rerun's register was lost).
4. The screen decisions: `docs/build/audit/2026-12-23/Sila-screens-decisions.pdf` (every screen, comment, answer and
   decision), `Sila-Russia-video-comments-plan.pdf`, the decisions' data in `docs/build/audit/2026-12-23/final/` and
   `screens/`, and `docs/build/SCREENS-LOCK.md`.
5. `docs/architecture/EBL-RUSSIA.md` (why the eBL is off; the reason stays there, never on a screen).
6. `docs/build/`: `TRADE-FLOWS.md`, `WORKFLOW-TABLE.md`, `REQUIREMENTS-TABLE.md`, `CHECK-PLAN.md`, `FACTS-PLAN.md`,
   `WORDING-ARCHITECTURE.md`, `RUSSIAN-TERMS.md`, `TEXT-AUDIT.md`, `MESSAGES.md`, `COVERAGE.md`, `RAIL.md`,
   `CONSOLIDATION.md`.
7. `research/`: `21_AI_SCOPE.md` (with 1a, the model's reading for the reviewer), `22_FUNCTIONAL_SPEC.md`,
   `notes/15_ext_russia_market.md`; the business plan, `brand/deck/Sila-Business-Plan-RU.pdf`.
8. `scripts/packs/` and the user packs 1 to 10. Real brokers' packs, where the owner provides them, are confidential:
   they stay on the stands, and no name, number or figure from them is quoted in any output.

A behaviour the owner decided is not a defect; a behaviour that differs from what the owner decided is (Appendix A).

## 3. Preparation (the lead, before any agent starts)

1. **Read the whole context:** the code, the material above, and every commit since the second audit
   (`git log 7b759c04..HEAD`), with its message: the readiness audit's codes live only there.
2. **Build the re-check list** (`RECHECK.csv`), with the second audit's columns (`id`, `source`, `claim`, `claimed`,
   `commit`, `rule`, `area`, `verdict`, `why`). One row per item claimed done since the second audit:
   1. every card of the second audit's `REGISTER.csv`, its `status` and `fixed_in` copied into `claimed` and `commit`;
      the merged ones under the card they were merged into; the one closed without a fix and the one waiting on the
      owner (SR-08, `main`) with what is true today;
   2. every RA-xx, R2-xx and Obs-xx code, gathered by script from the commit messages
      (`git log 7b759c04..HEAD --format='%h %s%n%b' | grep -oE '(RA|R2|Obs)-[0-9]+[a-z]?'`) and from the record of 22
      December, each with the commit that names it. A code the record lists and no commit names is a row with
      `commit` empty: the audit finds whether it was fixed;
   3. every owner decision since 14 December, one row each: the answers of 18 December (Q1, Q6 to Q9, `9110b0be`), the
      eleven of 21 December (`8c661c14`), those of 22 December (the change of truck, box 54, the insurer, company papers,
      `ed722852`), and those of 24 December (c14, c16, c8, c105, c106 in `facfdc23`; c22 in `929d87a7`; c37, c62, c11,
      c31 in `750cbd5b`; c38, c82, c93, c94 in `63ac1ca4`; the eBL off in `1e409771`);
   4. every screen decision the decisions PDF marks «Делаем», one row each with its code (`c5`, `m-files`, …) and the
      commit of SC1 to SC8 that built it;
   5. every removal in `SCREENS-LOCK.md`, one row each: gone everywhere, and its lock failing a commit that brings it
      back;
   6. the release runs' fixes (`85d60d53`, `12e8ac6c`, `1e409771`, `de7e3977`) and the coverage floors lowered on 24
      December (`server/scripts/coverage-floor.json`): each floor lowered only where removed screens took their tests
      away, never where a kept rule lost its test.

   Each row goes to the auditor whose area it is.
3. **Build the function inventory** (`FUNCTIONS.csv`) as the second audit did (its section 3, item 3), from today's
   code, by script: every command in `COMMANDS` with its rule in `policy.ts` and its schema in
   `server/src/core/registry.ts`; every check (`engine.ts`, `road.ts`, `summary-spec.ts`) with its law in
   `check-law.ts`; every customs signal; every checklist rule and requirement; every box of the declaration sheet; every
   page (`web/src/app/**/page.tsx`, the public pages included) and desk; every notice and e-mail
   (`server/test/spec/messages.json`); every outside feed; every function of `research/22_FUNCTIONAL_SPEC.md` and
   `README.md`. Mark the rows new since the second audit (`git diff 7b759c04`), and the rows the second audit judged:
   a row that "works" there is checked again only where a commit since touched its function.
4. **Build the seat list** (`SEATS.csv`) as the second audit did (its section 3, item 4), with these seats added:
   1. **the broker standing for its client:** the client on Sila, and the client off Sila, on every payment (the
      owner's Q6, 18 December), with the client's bank acts it sends from the importer's side;
   2. **the client off Sila** as the broker's file and its links show it, and the client on Sila while its broker runs
      the file;
   3. **a colleague inside a company** (c106): the file's handler; a colleague who doesn't handle it; the company's
      administrator, who sees all and reassigns; a handler who leaves; a file whose handler changes while a colleague
      has it open; at the importer, the broker, the forwarder, the supplier and the bank;
   4. **Sila's team:** the main administrator, «Финансы», a staff member; adding a bank, adding a customs officer (c22),
      and refused the shipping lines, agents and the view as an officer;
   5. **Sila's reviewer** of the regulation watcher, with the model's reading on and off.
5. **Build the configuration inventory** (`CONFIGS.csv`), by script: every choice a file is opened with (the new-shipment
   form, the broker's form for a client, `server/test/journeys.test.ts` `DIMS` and the guard "every choice at the
   opening is walked"), every value of each, and every pair of values. For each pair: the walk or live suite that drives
   it, or none. Then every turn (`server/test/spec/turns.ts`) under every payment and carriage. A choice, pair or turn
   with nothing behind it is a row for the auditor of its area to walk; one that fails is a card.
6. **Build the switch inventory** (`SWITCHES.csv`), by script, from `server/src/config.ts`, `env.ts` `switches()` and
   `render.yaml`: every setting that changes what a party sees or Sila does (`EBL`, `SANDBOX` and the sandbox build,
   `REG_ANALYSIS`, `SCREENING`, `REGULATION_WATCH`, `REGISTRIES`, `DILIGENCE`, `FX_RATES`, `COUNTRY_RISK`, `CLAMAV`,
   `READER_*`, `MAIL_*`, `ANCHOR_*` and `CHAIN_*`, `DCSA_PLATFORM`, `PASSWORD_SIGNIN`, `TRADE_RECORDS_YEARS`,
   `COMMAND_LOG_DAYS`, the rest the script finds). For each: its default, the value sila-ru runs (from §1 and
   `render.yaml`), the value CI's release run uses, and each value's effect walked on a stand. A value sila-ru runs that
   no walk or suite runs under is a card (the eBL's own default, off, among them).
7. **Build the screen-decision list** (`SCREENS.csv`): one row per screen of the decisions PDF, with its decision
   («Делаем», «Оставить», removed), the commit, the screen on today's build for each party that has it, and a verdict.
8. **The baseline.** Once, on the audited commit:
   - `bash scripts/check.sh --all --db`;
   - the reader gate (`npx tsx server/scripts/sim/corpus.ts --rescore`);
   - the second audit's reproductions (`docs/build/audit/2026-12-14/repro/`), each run once; one that still shows its
     defect is a card not fixed;
   - the first audit's proofs (`(cd server && npx vitest run test/zz-audit --maxWorkers=1)`), where they still exist.

   Record every result in `BASELINE.md`, with its log line. A failure here is a finding of its own, not a reason to
   stop. Run nothing whole after that.
9. **The stands.** As the second audit's (its section 3, item 6): PostgreSQL 16 on `127.0.0.1:5432`, a Keycloak
   container per agent on its own port with realm `sila_test`, each agent its own tests' database and, where it needs
   one, its own server built in live mode with the demo seed, `SANDBOX=on`, `TEST_ROUTES=true`, `MAIL_TRANSPORT=log`
   and chain anchoring off; the law-source mirror for the government sites. Each server runs with the eBL as sila-ru
   runs it (off) unless the check is of the eBL itself, then on. Check each stand signs in and opens a file before
   handing it out.

   | Agent | Tests' database | Keycloak | Its own server |
   |---|---|---|---|
   | RL | `sila_test_rl` | 8181 | `sila_stand_rl` on port 8105 (the year's turn, the clock moved) |
   | FD | `sila_test_fd` | 8182 | `sila_stand_fd` on port 8106 |
   | BR | `sila_test_br` | 8186 | `sila_stand_br` on port 8109 |
   | PS | `sila_test_ps` | 8183 | `sila_stand_ps` on port 8107 |
   | SC | `sila_test_sc` | 8187 | `sila_stand_sc` on port 8110 |
   | SR | `sila_test_sr` | 8185 | `sila_stand_sr` on port 8108 |
   | VF | `sila_test_vf` | 8184 | none |

10. **Dangerous tests** (load, injection, races, a database dropped, mass data, retention or the year's turn with the
    clock moved) run only on SR's or RL's own server and database.
11. **Cost.** Only the files a check touches are run (`node server/scripts/test.mjs core|db <file>`, single files, one
    live suite). Never two live suites at once on one database: they reset it. Read past CI runs through `gh api`
    instead of starting one.

## 4. Rules for every agent

As the second audit's section 4, all of it, with these added:

1. **The owner's screen decisions bind.** A screen that differs from what the decisions PDF settled is a card, whether
   the difference is a removal come back, a «Делаем» not built, or something new nobody decided. A screen the owner left
   as it was is not to be redesigned by a card.
2. **No reasons on client-facing unavailable states.** Where a feature is off or not yet available, the screen says
   so in its two words and nothing more (the owner, 24 December). An explanation of the law, the plan or the missing
   integration on a client's screen is a card.
3. **The year's turn is read, never assumed.** A rate, threshold, list or edition said to change on 1 January 2027 is
   a claim until its act is read at the source in the edition that brings it (section 6, "The turn of the year").
4. **Inside a company, a colleague is another party.** What one colleague sees, is told or is served by id that is
   another's file under c106 is judged as a leak.

## 5. The finding: one format for every agent

The second audit's card, field for field (its section 5): ID, Reopens, Severity, Section, Title, Where, What it's
about, What's wrong, The rule beneath it, What it threatens, How it should be, The fix, The guard, Basis, How checked,
Confidence, For the developer, Brought in by, Done when, Screenshot. The severities are the same. Two changes:

1. **Reopens** names the second audit's card, the RA-xx, R2-xx or Obs-xx code, the owner's decision (`c106`, `Q6`,
   `22 Dec: box 54`, …) or the screen decision it reopens, or "new".
2. **IDs** carry the six auditors' prefixes: `RL-`, `FD-`, `BR-`, `PS-`, `SC-`, `SR-`, numbered from 01 in this audit.

## 6. The team: seven agents, six at once, then one

Each auditor has five jobs, in this order:
1. **Re-check** its rows of `RECHECK.csv`: each claim holds at its rule (the rule and why, in the row) or becomes a
   card.
2. **Walk what nothing walks** in its area: its rows of `CONFIGS.csv` and `SWITCHES.csv` with nothing behind them, on
   its stand, as the party they reach, in Russian and in English, at desktop and phone width (390 px), recorded in
   `proof-<PREFIX>.csv`. A class of cases nothing covers gets one guard proposed, not a suite step per case.
3. **Give every row of `FUNCTIONS.csv` and `SEATS.csv` in its area a verdict,** with its evidence, against the law and
   the practice it serves.
4. **Look for what's new:** from each commit since the second audit, what it changed and what that could break nearby.
5. **Check the ideas** that bear on its area (below: the review's kinds of case, the year's turn).

### The ideas behind the reviews

The second audit's five kinds of case from the customs specialist's review (its section 6, "The ideas behind the
review": each party's own documents where the procedure needs them, a carriage handed on, one item in several parts,
several invoices in one carriage, words that narrow what the law leaves open) are checked again on today's code, in
every mode and configuration, with what changed since: the change of truck now marked on the way, box 54, boxes 18 and
21 from the vehicles' papers. Then the owner's walkthrough comments add their own kinds, each checked as a kind:

1. **The same fact shown twice, or two lists of the same files** (m-files, m-file, m-link): every place a party sees
   one fact or one list is the one source's; a second copy anywhere is a card.
2. **A step asking what the party has no reason to give** (c57: the ДТ number at release; c37 and c38: the contract
   on the client's card; c82: consent asked of the broker): every field asked of every party, checked against who
   holds it and who needs it.
3. **Sila acting as a body it isn't** (c22: viewing a desk as an officer; c16: Sila adding lines and agents): every
   act Sila's team can take, against what is Sila's to do.
4. **A document handled twice or in two ways** (c59, c61, c64: two uploads, the instruction filled in Sila, a second
   invoice): every document has one way in for each party that may bring it.
5. **Words that explain instead of saying** (c56, c55, the eBL's reason): every lead, hint and refusal says what is and
   what to do, in one line.

### The turn of the year

Owned by RL, with FD for money and SR for the clock. For each item: the act and the edition that changes it, read at
the source; what Sila holds; a file declared on 31 December 2026 and one on 11 January 2027 (the first working day),
on RL's stand with the clock moved; and what every party is shown on each side.
1. The ЕТТ's rates and notes that end on 31 December 2026 or start on 1 January 2027, and the tariff file Sila holds.
2. Russia's own rates (ПП № 2240 and its kin), the preferences (Решение Совета ЕЭК № 8 and its amendments), the
   anti-dumping and other measures ending or starting.
3. The customs fee (ПП № 1637 as in force in 2027), excise rates for 2027 (НК РФ ст. 193), the recycling fee's
   coefficients for 2027 (said, never estimated), VAT.
4. Technical regulations coming into force (ТР ЕАЭС 047/2018 from 1 January 2027) and lists amended from that day.
5. The production calendar for 2027 (`home.ts` `CALENDAR`) against the Government's decree: the holidays of 1 to 8
   January, deadlines and temporary storage across them.
6. The Bank of Russia's rates over the holidays: which rate applies on a day it sets none, and the FX feed then.
7. Sanctions and screening lists, the food embargo's term (ПП № 778's extension) and country regimes with an end date.
8. Retention and the command log's age counted across the year.

### The agents

| # | Agent | Prefix | Its area |
|---|---|---|---|
| 1 | Rules, law, tariff, the declaration, customs and the bodies, the year's turn | RL | the second audit's agent 1, all of it; the turn of the year; boxes 18, 21, 29, 44, 54 as built since; customs signals after the removal of UN Comtrade (c5): what remains, on what basis |
| 2 | Documents, reading, transport, the importer's flow and money | FD | the second audit's agent 2 for files the importer runs: documents, the reader, transport and the change of truck, the flow, banks, Sila's fee, the packs; the importer's, supplier's, forwarder's, carrier's and bank's seats |
| 3 | The broker running a client's file | BR | every file a broker opens for its client, on Sila and off it, on every payment, mode and post: what the broker may do for the client and what stays the client's (`importerSide`, `opensOn`, `canNameSupplier`), the client's bank acts, the client's documents and originals, the Union-goods files, the broker's leads, signing and release; the broker's seats; the client's seats |
| 4 | Screens, words and e-mails | PS | every party's screens against the owner's screen decisions (`SCREENS.csv`), the design rules of `CLAUDE.md`, the five kinds of case of the walkthroughs, Russian first; every notice and e-mail; the notifications screen; Sila's team, the people with no account and those who left or are invited |
| 5 | The screen lock, the switches and the public site | SC | every removal of `SCREENS-LOCK.md` gone everywhere and its lock proved; every switch of `SWITCHES.csv` walked in each value, the eBL off and on, the sandbox build against the release build; the public pages served by the app against `CLAUDE.md` (no other market, the site's copy rules, every link resolving, phone width) |
| 6 | Security, data, people inside a company, the server, and the release and deploy system | SR | the second audit's agent 4, all of it; c106 at the SQL and in every read (`seesOwn`, `kept.ts`, notices, messages, the event stream, search, PDFs, `/verify`); migrations 0050 and 0051 on a database with data, and what `/verify` says of a package PDF made before them; the regulation watcher's model reading (what it sends, where, under what switch, against `21_AI_SCOPE.md` 1a and 152-ФЗ); the release run 51642699843 and the coverage floors; the deploy branch `sila-ru` and Render's settings as the docs state them |
| 7 | Verifier | VF | the second audit's agent 5, all of it, on the six auditors' cards and re-check rows |

The seats go to the agents by area: RL customs and the bodies; FD the importer, supplier, forwarder, carrier and bank;
BR the broker and its client in every standing; PS Sila's team, the people with no account and those who left or are
invited; SR every colleague of c106, at every company kind. The API's answers for every seat come from one script the
lead writes and SR runs on its stand (`seat-commands.csv`, as in the second audit), with the colleagues of c106 added
as seats of their own.

Each auditor writes at the top of its file what it covered and what it didn't, with why. Nothing is left silently
unchecked.

## 7. Assembly (the lead)

As the second audit's section 7: merge (one cause, one card; the verifier's corrections bind); trace by script (every
`path:line` resolves at the audited commit; every "fails", "not held" and "nothing behind it" in `RECHECK.csv`,
`FUNCTIONS.csv`, `SEATS.csv`, `seat-commands.csv`, `CONFIGS.csv`, `SWITCHES.csv`, `SCREENS.csv` and `proof-*.csv`
carries a card ID in the register); screenshots with the error outlined in red; the backlog. The report's sections:

1. что заявлено сделанным после второго аудита и держится;
2. что вернулось, исправлено на примере, а не в правиле, или потерялось вместе с журналом повторного аудита;
3. решения владельца по экранам: построено, убрано, заперто;
4. страны, происхождение и товары: запреты и разрешения;
5. тариф, платежи и таможенная стоимость;
6. переход на 2027 год;
7. документы и чтение;
8. перевозка, транспортные документы и перецепка;
9. декларация;
10. ход досье и роли;
11. брокер ведёт досье клиента;
12. таможня, органы контроля и сигналы для таможни;
13. банки и деньги, плата Sila включительно;
14. письма и уведомления;
15. экраны и слова;
16. переключатели развёртывания и сборка песочницы;
17. публичный сайт;
18. сервер, данные и безопасность, сотрудники внутри компании включительно;
19. система выпуска и поставки;
20. пакеты и реальные поставки;
21. каждое открытие досье, каждый поворот и каждое место.

## 8. What you hand back (not PDFs)

In `docs/build/audit/<date>/` (the day the audit starts), committed with `[skip render]` on a branch of its own
(`audit/ru-3-<date>`), pushed; the owner decides where it goes. The deliverables are in Russian; code, paths and
commands stay as they are.

1. **`REPORT.html`:** as the second audit's (its section 8, item 1), with on the cover also: the screen decisions
   checked, built, missing and come back; the removals locked and proved; the opening's choices, pairs and turns, and
   how many have a walk behind them; the switches and how many values are walked; the year's items, held and not.
   Its tables add: by screen decision, by switch, by opening choice, by colleague's standing (c106), and the year's
   turn item by item.
2. **`FINDINGS.md`:** for the developers, in the order to fix, grouped by the function they change.
3. **`REGISTER.csv`:** the second audit's columns, the three left blank for the developers (`status`, `fixed_in`,
   `note`). **`BY-FILE.csv`:** `path`, `function`, the card IDs.
4. **`RECHECK.csv`, `FUNCTIONS.csv`, `SEATS.csv`, `seat-commands.csv`, `CONFIGS.csv`, `SWITCHES.csv`, `SCREENS.csv`.**
5. **`proof-*.csv`:** each case walked, with its result.
6. **`BACKLOG.md`:** everything still open, one ordered list: the cards, the second audit's cards not held, the open
   items of `NEXT-STEPS.md` (TR-01 to TR-04's open items, CF-06, §7).
7. **`repro/`:** the reproductions, outside every suite. Guards are proposed in the cards, not written into the suites.

## 9. The quality bar

The second audit's (its section 9), every point, and:
1. Every screen judged against the owner's decision for it, never against taste.
2. Every removal proved gone at every layer, and its lock proved to fail when the thing comes back.
3. Every choice at the opening, every pair of them, every turn and every switch value has a walk, a verdict or a card.
4. Every item of the year's turn read at its source in the edition that brings it, and checked on both sides of the
   day.
5. Every colleague's standing (c106) walked signed in as that colleague; no leak inside a company judged lighter than
   one between companies.
6. The lost register of the readiness audit's rerun accounted for: each code it held is held, not held, or "not
   found", with why.

---

## Appendix A: the owner's decisions (not defects; each listed once under "what was left out" where it bears on a card)

The second audit's Appendix A, items 1 to 17, with item 6 replaced and these added:

6. **The eBL is off** where Sila runs (`EBL=off` by default, the owner, 24 December 2026): shown greyed, «Пока
   недоступно», and nothing more. It is turned on in the code (`server/src/config.ts`), never from a screen (the owner,
   24 December: «оставь это лучше в коде»). Its standing as a Russian electronic bill waits on ГИС ЭПД and an enhanced
   signature (CF-06, `docs/architecture/EBL-RUSSIA.md`).
18. **The broker may run a client's file alone,** for a client on Sila or off it, on any payment; an eBL still needs
    the client on Sila; the client's bank acts are sent from the importer's side (18 December, Q6).
19. **The broker who opened a file names the next supplier** when the first declines (18 December, Q1).
20. **Declaring without the preference** at the full rate is the declarant's choice; the certificate is then not asked
    (21 December).
21. **The release mark leads before settling with a bank;** the delivery order is no longer asked once released (21
    December).
22. **The change of truck** is marked on the way by the importer or its broker, before or after the border, and can be
    taken back; nothing is asked at setup; no customs step (22 December).
23. **Box 54's contract** is the broker's to enter, optional, never holding signing (22 December).
24. **A company's papers** are checked by hand by Sila's reviewer with their issuer; the registers come later (c14).
25. **Shipping lines and agents** come in by the link of the file that names them; Sila's team adds only banks (c16).
26. **Sila's details and books** are kept by its main administrator and «Финансы» (c8).
27. **A file has the person who answers for it** (c106): named by the team's administrator or the first who worked on
    it; a colleague sees and is told of their own files only; the administrator sees all and reassigns.
28. **A model reads each change the watcher finds** for Sila's reviewer, who confirms or rejects it; a rule changes only
    in code; off unless `REG_ANALYSIS=claude` (c105).
29. **Sila adds customs officers and opens nothing as one** (c22).
30. **The screens as settled on 24 December** (`Sila-screens-decisions.pdf`, `SCREENS-LOCK.md`): what was removed
    stays out; what was left stays as the videos show it.
31. **One invoice per supplier;** another supplier's invoice is its own step (c64).
32. **The release is marked by its day only,** with no ДТ number or customs reference (c57).
33. **The forwarder running a client's file** was taken back out: brokers only, for now (15 December, `1463a6b4`).

## Appendix B: known and waiting (report only where the product claims otherwise, or it is worse than recorded)

The second audit's Appendix B, with these:
- **SR-08:** `main` waits on the owner's word (consolidation, `NEXT-STEPS.md` §7 item 6), and with it the scheduled runs
  from `main`.
- **The sign-in pages** (Keycloak's realm) and **three reader gaps** on Russian documents, as the record of 22 December
  lists them.
- **The rerun's lost register** (R2-01 to R2-122): what the commit messages recover is the record.
- **A broker's file for a client off Sila** under a credit or collection: the client's bank steps as built (`NEXT-STEPS.md`
  §7 item 7).
- **The registers read by the server** instead of by hand (ЕГРЮЛ/ЕГРИП, the FCS register of representatives,
  Rosfinmonitoring's personal account): later, once Sila has the access (c14).

## Appendix C: commands

```sh
git rev-parse HEAD                                    # the commit audited
bash scripts/check.sh --all --db                      # the baseline, once
npx tsx server/scripts/sim/corpus.ts --rescore        # the reader gate
node server/scripts/check-screens.mjs                 # the screen lock
node server/scripts/check-home.mjs                    # nothing of another market
node server/scripts/test.mjs core <file>              # one test file, to reproduce
git log --oneline 7b759c04..HEAD                      # what changed since the second audit
git log 7b759c04..HEAD --format='%h %s%n%b' | grep -oE '(RA|R2|Obs)-[0-9]+[a-z]?' | sort -u   # the readiness codes
git log --oneline --grep "<card id>"                  # the commit that closed a card
git log -S "<code>" --oneline -- <path>               # the commit that brought a line in
git blame -L <line>,<line> <commit> -- <path>         # who last changed a line at the audited commit
gh api "repos/sila-trade/Silatraderussia/actions/runs?per_page=30"   # CI's record, read only
curl -s https://sila-ru.onrender.com/api/health       # what sila-ru runs; nothing else on it
```
