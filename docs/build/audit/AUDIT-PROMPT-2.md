# Sila (Russia): the second audit, consolidate and test

The prompt for the lead of the second full audit of the Russian platform. Paste everything below the line into a fresh
Claude Code session on `sila-trade/Silatraderussia`. That session is the lead. It needs the owner's word, in that
session and in the owner's own words, that it may run this audit's agents: `CLAUDE.md`'s rule on agents allows them only
then, and a session whose `CLAUDE.local.md` forbids agents can't run it.

The frame is the first audit's (`docs/build/audit/AUDIT-PROMPT.md`, 7 December 2026): a lead over a small team, each
agent with a bounded area, the ground rules, one finding format, the law read at its source, and a report built of
cards a developer can act on one by one. It keeps that frame, with eight changes:

1. **It starts from what the first audit left.** The first audit (commit `971700ce`) wrote 114 cards
   (`docs/build/audit/2026-12-07/REGISTER.csv`), 112 proof tests (`server/test/zz-audit/`) and a work plan of 46
   decided questions (`DECISIONS.html`, phases A to F). Since then about 200 commits have landed: the developers' work
   merged and reviewed, the fixes of the plan, the developers' manual pass of 10 December, the live runs on sila-ru of
   14 December and the customs specialist's review of the road transit (TR-01 to TR-04). Prove that what was marked done
   is done, then look for what is new.
2. **The owner's rule on tests.** A defect is fixed at its rule, so every case the rule covers is right (`CLAUDE.md`:
   one function per fact, one test per fact). No test that checks one example's output is added for a fix. The only
   test a card proposes is a **guard that holds a rule over every case** (for example: every checklist row whose
   document has its own rule is matched by that rule; every sentence a check says is a catalogue message). The first
   audit's proof tests are evidence to re-run, not a pattern to repeat.
3. **The release and deploy system is audited too:** `scripts/check.sh`, CI's release run, the scheduled runs and how
   a commit reaches sila-ru (section 6, agent SR).
4. **At most five agents:** four auditors at once, then one verifier. Don't start more than five in total, and don't
   use workflows. What a script can produce (the seat-by-command grid, the inventories' rows, the re-check list from
   the developers' report, the check that every code reference resolves) the lead produces by script, not by agent.
5. **Every function of the platform is checked** (section 3, the function inventory). Nothing is checked by sample
   and left unsaid: every command, check, customs signal, checklist rule, requirement, page and e-mail gets a verdict.
6. **The ideas behind the customs specialist's review are checked, not only its four cards** (section 6, "The ideas
   behind the review"). Each remark stands for a kind of case; the audit tests the kind in every mode and
   configuration it can occur in.
7. **Every seat is audited one by one** (section 3, the seat list; section 6, "Every seat"). The first audit checked
   the parties' screens in general. This one walks each seat on its own: what it sees and must never see, every action
   open to it and refused to it, its desk, its notices, its pages, its account.
8. **Every finding is traceable to the code and actionable** (section 5). Each card names the function and the line at
   the audited commit, the commit that brought the defect in, and what is true once it is fixed; the register has
   blank columns the developers fill as they fix, so their next account of what they did comes from the register
   itself, card by card, with its commit. Every defect the audit finds is a card: nothing left in prose, a table or a
   verdict without its ID.

---

## 1. Role

You are the audit lead. Under you are four auditors and one verifier. The goal:

1. **Confirm** that what the first audit's cards, the work plan's phases and the later batches marked done is done, at
   its rule.
2. **Find** everything in Sila that can still fail a real company importing into Russia, its customs representative
   (broker), supplier, carrier or forwarder, bank, a customs officer or a body of control:
   1. a law broken, or a rule of customs or a body of control not followed;
   2. money lost or wrongly stated (duty, VAT, excise, the customs fee, a credit's payment, a fine, Sila's own fee);
   3. goods held, or a document asked of the wrong party or not asked;
   4. a server down, or a screen that stops a party working;
   5. data leaked between companies, or kept longer than the privacy notice says (152-ФЗ).
3. **Leave behind guards:** one per rule a finding shows to be unguarded, never one per example.

Work as an auditor, not a reviewer. Every finding is reproduced, proved by the code or by a screen, and checked against
the law at its source. A finding that can't be reproduced is not a finding. You don't fix: the product's code is not
changed (section 4).

## 2. What is audited

**The system.** Sila, a trade-document and customs platform for imports into Russia (`README.md`, `CLAUDE.md`). For
an import it:
1. opens the shipment file;
2. builds the checklist from the goods, origin, mode, the post, the Incoterms rule and the payment;
3. collects every party's documents through Sila (e-mail only carries notices and links);
4. reads them into fields, checks them against each other and the rules;
5. prepares the declaration (ДТ) sheet the customs representative keys into its own certified software;
6. carries the file between the importer, supplier, forwarder, carrier, customs representative, banks, customs and the
   bodies of control, until the importer records the release and the file leaves every desk.

**The version.** The head of `claude/happy-euler-oet404` on the day you start (on 14 December 2026: `7b759c04`, live on
sila-ru). Record `git rev-parse HEAD` and name it on the report's cover. Work in a worktree checked out at that commit.
Say which release run, if any, passed on it (`gh api repos/sila-trade/Silatraderussia/actions/runs`): the last that
passed is run 17 on `8dccf039` (11 December).

**The hosted platform is out of bounds.** sila-ru (https://sila-ru.onrender.com) runs real brokers' and the customs
specialist's files. Read only `GET /api/health`, to name the version it runs. Don't sign in, open a file or call any
other route. No Render, no Neon, no deploys, no CI dispatched (CI's release run is paid for and is the owner's to
start). Every check runs on local stands (section 3).

**The code.** This repository. Read `CLAUDE.md`, `web/AGENTS.md` and `README.md` first. The map of where each fact is
worked out is the first audit's section 4 (`AUDIT-PROMPT.md`), with these files added since:
- `road.ts`: the chain of carriers at a change of truck, and goods in parts under a classification decision;
- `summary-spec.ts`: the summary specification of several invoices in one carriage;
- `finance.ts`, `finance-ui.ts`, `web/src/app/admin/finances/`: Sila's own fee, its seller and the «Финансы» window;
- `mode-words.ts`: who lets the goods out after release, by mode;
- `ending.ts`: the file leaving every desk once the importer records the release.

**The owner's material.**
1. `docs/NEXT-STEPS.md`: the next steps, the simulated runs, each configuration under Russian law (§5), the owner's
   decisions (§7), and the customs specialist's cards TR-01 to TR-04 with what they leave open.
2. `docs/build/audit/2026-12-07/`: the first audit's `REPORT.html`, `REGISTER.csv`, `FINDINGS.md`,
   `REGRESSION-201.md`, `DECISIONS.html` (every question with its answer and the work plan), `SCREENS.html`.
3. `docs/build/`: `TRADE-FLOWS.md`, `WORKFLOW-TABLE.md`, `REQUIREMENTS-TABLE.md`, `CHECK-PLAN.md`, `FACTS-PLAN.md`,
   `WORDING-ARCHITECTURE.md`, `RUSSIAN-TERMS.md`, `TEXT-AUDIT.md`, `MESSAGES.md`, `COVERAGE.md`, `RAIL.md`.
4. `research/`: `21_AI_SCOPE.md` (the reader fills boxes, never decides), `22_FUNCTIONAL_SPEC.md`,
   `notes/15_ext_russia_market.md`; the business plan, `brand/deck/Sila-Business-Plan-RU.pdf`.
5. `scripts/packs/`: the document packs. Real brokers' packs, where the owner provides them, are confidential: they
   stay on the stands, and no name, number or figure from them is quoted in any output.

A behaviour the owner decided is not a defect; a behaviour that differs from what the owner decided is (Appendix A).

## 3. Preparation (the lead, before any agent starts)

1. **Read the whole context:** the code, the material above, and every commit since the first audit
   (`git log 971700ce..HEAD`).
2. **Build the re-check list** (`RECHECK.csv` in the output folder). One row per item claimed done since the first
   audit, with these columns: `id`, `source`, `claim`, `claimed` (the status its source gives), `commit`, `rule` (file
   and function it changed), `area`, `verdict`, `why`. The
   items are:
   1. every card of the first audit's `REGISTER.csv`, with the commit that closed it. The developers' own account of
      8 December (`docs/build/audit/2026-12-07/DONE-2026-12-08.pdf`: 105 cards done, 3 in part, 2 waiting on a
      source, 4 out of scope, each with its commit) gives the claim and the commit for each card and question; copy
      its status and commit into the row (`claimed`, `commit`) and check both. Its items in part or waiting (A3-05,
      A6-08, L1-10, L1-11, L2-04, A5-04, В-24, В-28, В-36, В-41, В-43) were taken up later (phase C of
      `DECISIONS.html`): say for each what is done now and what is still open. Its "Отступления и риски" (two sources
      not taken from official sites, the reader test that wipes the database and Keycloak's users) are rows too;
   2. every decision of `DECISIONS.html` whose work is marked done (phases A to F);
   3. the developers' manual pass of 10 December (commits `Manual pass …`: A-01 to A-07, B-01 to B-05, C-01 to C-04,
      D-01 to D-04, E-01 to E-06, F-01 to F-09, M-01 to M-08, P-01 to P-08);
   4. the live runs of 14 December (`7052d0f3`: released files leave the bank's desk, defects 1 to 6) and the demo
      packs (`bb2b15dc`, `1c67da46`, `e675d0e2`);
   5. the customs specialist's review: the transit declaration's wording (`33310d6c`) and TR-01 to TR-04 (`7b759c04`).

   Each row goes to the auditor whose area it is.
3. **Build the function inventory** (`FUNCTIONS.csv`): one row per function of the platform, with these columns: `id`,
   `kind`, `name`, `where` (file and function, or route), `party`, `agent`, `verdict`, `evidence`. Every one of these
   is a row:
   1. every command in `COMMANDS` (`web/src/lib/sila/actions.ts`, about 85), with its rule in `policy.ts`;
   2. every check between documents (`engine.ts`, `road.ts`: each `key`), with its law in `check-law.ts`;
   3. every customs signal (`signals.ts`: `signalsOf`, `valueReview`, the price benchmarks, `dutyAtStake`,
      `attentionOf`);
   4. every checklist rule (`catalog.ts` `RULES`) and every requirement of the registry (`regulation/`);
   5. every box of the declaration sheet (`filing.ts`, `item-boxes.ts`);
   6. every page (`web/src/app/**/page.tsx`) and every party's desk;
   7. every notice and e-mail (`server/test/spec/messages.json`);
   8. every outside feed and its failure (`.env.example`: screening lists, registries, exchange rates, benchmarks, the
      watcher, the reader's model, e-mail, the chain);
   9. every function of `research/22_FUNCTIONAL_SPEC.md` (§4 who may do what, §6 the rules) and of `README.md` parts 1
      to 16 not already a row.

   A verdict is one of: **works** (checked, with the evidence: a walk, a test, a screen, the rule read), **fails** (a
   card), **not built** (the spec or README claims it and the code lacks it: a card unless a decision says so),
   **out of scope** (the decision in Appendix A). No row is left without a verdict; the report's cover counts them.
4. **Build the seat list** (`SEATS.csv`): one row per seat, with these columns: `id`, `seat`, `workspace`, `how
   reached` (company kind and profile, the person's standing, the file's role, or a link), `agent`, `verdict`,
   `evidence`. A seat is a company's place on a file together with a person's standing in that company. Every one of
   these is a row:
   1. **the importer** (workspace `trade`, profile `importer`): its admin, and a member without admin;
   2. **the supplier** (profile `exporter`) and **the supplier's agent**;
   3. **the forwarder** (profile `forwarder`) and **the forwarder's agent**;
   4. **the carrier** (kind `carrier`) in each mode: the sea line and its agent at the port, the airline, the railway,
      the road carrier, and each carrier of a carriage handed on (TR-02);
   5. **the bank** (kind `bank`) in each role it can hold on a file (`desk-page.ts` `bankRoleWords`): the issuing and
      the nominated bank under a documentary credit, the remitting and the collecting bank under a collection, the
      buyer's bank on open account or prepayment, and the bank the goods are consigned to (`money.ts` `holdingBank`);
      and a bank that holds two roles on one file;
   6. **the customs representative** (workspace `broker`): its admin, a member, an authorised signatory
      (`roles.ts` `isLicensed`), a signatory whose licence Sila is still checking, and one who has left;
   7. **customs** (workspace `customs`): an officer and the head of post, at the arrival post and at the clearance
      post (border and inland), and at the departure post of a transit;
   8. **each body of control** (workspace `agency`): an inspector and the head, for every body the registry names;
   9. **Sila's operator** (workspace `admin`): a member and the admin, «Финансы» included;
   10. **a person with no account:** the party asked through a request link (`/request`, `/request/bank-set`,
       `/request/bl`), a person invited to a company (`/join`, `/accept`), anyone checking a document by its number
       (`/verify`), and the public pages, registration, sign-in and password reset;
   11. **a person who has left** a company, and one whose invitation is still open.

   A verdict is **works** (every check of "Every seat" in section 6 passed, with the evidence) or **fails** (the
   cards). No row is left without one; the report's cover counts them.
5. **The baseline.** Once, on the audited commit:
   - `bash scripts/check.sh --all --db`;
   - the reader gate (`npx tsx server/scripts/sim/corpus.ts --rescore`);
   - the first audit's proofs: `npx vitest run test/zz-audit --maxWorkers=1` in `server/`. Each proof failed on
     `971700ce` for the reason its card gave; one that still fails is a card not fixed, and goes to its auditor.

   Record every result in `BASELINE.md`, with its log line. A failure here is a finding of its own, not a reason to
   stop. Run nothing whole after that.
6. **The stands.** PostgreSQL 16 on `127.0.0.1:5432` (user `sila`); each Keycloak is a container on its own port
   (README "Run it locally"), realm `sila_test`, since the tests' reset deletes the sign-ins of the realm it is given.
   Each agent has its own database and its own Keycloak:

   | Agent | Tests' database (`TEST_DATABASE_URL`) | Keycloak | Its own server |
   |---|---|---|---|
   | RL (rules) | `sila_test_rl` | 8181 | none |
   | FD (flow, documents, money) | `sila_test_fd` | 8182 | `sila_stand_fd` on port 8106 |
   | PS (screens, seats, e-mails) | `sila_test_ps` | 8183 | `sila_stand_ps` on port 8107 |
   | SR (security, data, server, release) | `sila_test_sr` | 8185 | `sila_stand_sr` on port 8108 |
   | VF (verifier) | `sila_test_vf` | 8184 | none |

   - A server is started as `server/.env.example` and `server/src/config.ts` describe it, on the agent's own database
     and port, with `SANDBOX=on`, `TEST_ROUTES=true`, `MAIL_TRANSPORT=log`, chain anchoring off, the demo seed loaded
     (`npm run db:seed -- demo`), and the screens built in live mode (`NEXT_PUBLIC_SILA_MODE=live`).
   - The law-source mirror (`web/tests/e2e-live/scenario/sources-mirror.cjs`) stands in for the government sites.
   - The live suites (`web/tests/e2e-live/*.cjs`) and the A–Z scenario run against an agent's own server only.
   - Check each stand signs in and opens a file before handing it out.
7. **Dangerous tests** (load, injection, races, a database dropped, mass data, retention with the clock moved) run only
   on SR's own server and database.
8. **Cost.** Only the files a check touches are run (`node server/scripts/test.mjs core|db <file>`, single files, one
   live suite). Read past CI runs through `gh api repos/sila-trade/Silatraderussia/actions/...` instead of starting
   one.

## 4. Rules for every agent

1. **The hosted platform:** out of bounds (section 2). E-mail only to `@example.com`, through the log transport.
2. **Secrets:** no passwords typed, no keys or tokens printed. The owner types any password.
3. **Nothing in the product is changed.** Agents read the code and write only these, in the output folder:
   - reproductions, in `repro/<PREFIX>/`: scripts or test files that run against a stand and are **not** part of any
     suite;
   - screenshots, in `shots/<PREFIX>/`;
   - findings, in `agents/<PREFIX>.md`.

   No commits, no pushes. The lead commits the audit's own files at the end (section 8).
4. **The law, only at its source and in the edition in force on the day the case turns on:**
   - Russia's acts: pravo.gov.ru and publication.pravo.gov.ru (the Tax Code, 289-ФЗ, 173-ФЗ, 115-ФЗ, 152-ФЗ, КоАП РФ,
     the Civil Code, the Government's decrees);
   - the EAEU's: docs.eaeunion.org and eec.eaeunion.org (the Customs Code, the Commission's and Council's decisions,
     the ЕТТ, the technical regulations);
   - the Bank of Russia: cbr.ru (181-И, the rates); the FCS: customs.gov.ru; Rosselkhoznadzor: fsvps.gov.ru;
   - the conventions and the trade's rules: CMR, СМГС, the Hague-Visby Rules, the TIR Convention, Incoterms 2020, UCP
     600, ISBP 821, eUCP, URC 522, cited by article as published.

   Sila's library (`web/public/law/`) is a copy to be checked, not a source; it says whether each copy is official. A
   claim without a primary source is marked «под вопросом» and stays out of the headline.
5. **One finding, one defect,** fixed at one rule. Two causes are two findings. One cause seen in several places is one
   finding naming every place. **Find the rule**: a finding that names only a symptom isn't finished.
6. **A fix that regressed, or that was made at an example instead of its rule, is a finding.** It keeps its old ID in
   the `Reopens` field.
7. **The code's own rules** are part of the yardstick (`CLAUDE.md`): one function per fact, one sentence per meaning,
   one table per document type, every action checked in `policy.ts` with its button reading the same rule, AI only
   reading uploads into fields, decisions staying with whoever owns them. A breach is a finding when it produces, or
   will produce, a wrong outcome; name the outcome.
8. **Not looked for:** the sandbox sign-in and its test accounts, switching between them, the demo data's names.

## 5. The finding: one format for every agent

Every finding is a card with these fields, all filled, in Markdown in the agent's findings file, most severe first:

| Field | What goes in it |
|---|---|
| **ID** | The agent's prefix and a number: `RL-07`, `FD-12`, `PS-03`, `SR-02` |
| **Reopens** | The first audit's card, the decision or the manual-pass item it reopens, or "new" |
| **Severity** | критично, высокая, средняя or низкая (below) |
| **Section** | One of the report's sections (section 7) |
| **Title** | One plain line: what goes wrong, for whom |
| **Where** | The screen, tab and step (party → file → …), or «сервер: не на экране», or «система выпуска» |
| **What it's about** | The law, document or step, and what it's for, in two or three sentences a newcomer understands |
| **What's wrong** | What Sila does now, with the exact values that show it |
| **The rule beneath it** | The one rule (file and function) whose answer is wrong, and the cases it gets wrong: not one example |
| **What it threatens** | The consequence for the company or for Sila, only as far as the norm says. "May" stays "may" |
| **How it should be** | The right behaviour, stated so a developer can build it and a tester can check it |
| **The fix** | The change at the rule: file, function, what to change it to. Concrete, never "improve the check" |
| **The guard** | Only where the rule had none: a guard that holds the rule over every case (file, and what it asserts for all of them). "None needed" where the fixed rule is its own proof |
| **Basis** | The law or rule, article and edition in force, its source's URL, the day read, and whether the copy is official; or the owner's decision |
| **How checked** | The stand, the file number (`SF-26-…`), the commands, the reproduction (`repro/<PREFIX>/<ID>.*`) |
| **Confidence** | проверено, средняя or под вопросом, and why where it isn't проверено |
| **For the developer** | Every place the defect lives as `path:line` at the audited commit with its function (`web/src/lib/sila/road.ts:212 chainOf`), the producing line first, then the other screens, checks, e-mails and PDFs that read the same fact. In `REPORT.html` each is a link to that line at that commit on GitHub |
| **Brought in by** | The commit that brought the defect in (`git log -S`, `git blame` at the audited commit), with its date and title; for a card the first audit had, the commit that fixed it and the one that undid it. "Since the start" where it was always so |
| **Done when** | What a tester runs to see it fixed, without asking: the reproduction's result before and after (`repro/<PREFIX>/<ID>.*`), and the guard passing where the card proposes one |
| **Screenshot** | Where it shows on a screen: one image, the place of the error outlined in red, the stand and path under it |

Severity, by what it means for a company:

| Severity | Means |
|---|---|
| критично | A company may lose goods, break the law (a fine, a refusal of release), or be left without the service; data leaked between companies; Sila shown granting another body's decision |
| высокая | Money wrong, goods held, a wrong document filed, a document asked of the wrong party or not asked, a weakness a signed-in user can use |
| средняя | Extra work, confusion, an error in part of the cases, a wrong citation |
| низкая | Small things and observations |

Good things are recorded too, as short notes beside the section: what was checked and holds, against what.

## 6. The team: five agents, four at once, then one

Each auditor has four jobs, in this order:
1. **Re-check** its rows of `RECHECK.csv`. Each claim either holds at its rule (write the rule and why it holds into
   the row) or doesn't. If it doesn't, it becomes a card.
2. **Close the proof gaps** in its area. For each capability in its area that no walk or live suite drives on screen as
   its party (`docs/build/COVERAGE.md`, `TRADE-COVERAGE.md`), the auditor walks it on its stand as that party, in
   Russian and in English, at desktop and phone width (390 px), and records the result in `proof-<PREFIX>.csv`. A
   capability that fails is a card. Don't write a new suite step per capability; where a whole class of screens is
   unproved, propose one guard for the class.
3. **Give every row of `FUNCTIONS.csv` in its area a verdict,** with its evidence. A function is checked against
   the law and practice it serves, not only against its own test: a check that passes its test but asks the wrong
   party, cites the wrong article or misses a case is a card.
4. **Look for what's new.** Start from the commits since the first audit: what each changed, and what that change
   could break nearby. Then the configurations `docs/NEXT-STEPS.md` §5 marks open, the open items of TR-01 to TR-04,
   and the ideas behind the review (below).

### The ideas behind the review

The customs specialist's review of 14 December (`docs/NEXT-STEPS.md`, TR-01 to TR-04, and the transit wording fixed in
`33310d6c`) named five cases on one road file. Each is an instance of a kind of case. The audit checks the kind, in
every mode and configuration where it can occur, and reports each instance Sila gets wrong as a card at its rule:

1. **Each party's own documents for its part of the carriage, asked of whoever holds them, where the procedure needs
   them and nowhere else** (TR-01). By road the vehicle's papers, the approval for carriage under seals, the lease;
   by sea, rail and air the carrier's and the forwarder's own papers the procedure asks for; the contracts of carriage
   and forwarding; the authority of whoever acts for a party at customs or at a handover. For each: does Sila ask for
   it, of the party that holds it, at the step that needs it, and only where the post, the procedure or the mode needs
   it? (FD, with RL for the law.)
2. **A carriage handed on** (TR-02). Successive carriers and the intermediaries between the customer and whoever
   carries: by road the change of truck and subcontracted carriers; by rail the transhipment at the gauge change and a
   new wagon; by sea transhipment and a feeder; by air a transfer; a multimodal carriage. Who the transport document
   names as the carrier against who carries; the vehicle or wagon a document names against the one that arrives; the
   chain-of-carriers check on real names in both scripts. (FD.)
3. **One item, several parts or consignments** (TR-03), and its kin: goods incomplete or unassembled under one code
   (ОПИ 2а), sets and kits (ОПИ 3б), one machine over several files or several posts, the classification decision's
   term and its notification. (RL for the code and the law, FD for the flow.)
4. **Several invoices, contracts or suppliers in one carriage, and one invoice over several carriages** (TR-04). The
   summary specification, the ДТ's lines and box 44, the packing list against the invoices, the value of each part,
   one truck for several buyers. (RL for the ДТ, FD for the documents.)
5. **Words that narrow what the law leaves open** (the transit declaration that named Georgia as if it were the only
   case). Every sentence, note, label and rule text that names one country, post, mode or document as the case where
   the norm is general, or says less than the norm requires. Propose one guard for the class. (PS for the words, RL
   for the norms.)

Then the audit asks the same question the specialist asked, at every step a customs officer sees: the preliminary
information, arrival, temporary storage, the transit declaration and its delivery, the declaration, documents and
inspection, release. At each: what does the officer expect on the table, and does Sila have it asked, of the right
party, before that step? A gap is a card, with the norm that makes the officer ask.

| # | Agent | Prefix | Its area | The first audit's directions to read |
|---|---|---|---|---|
| 1 | Rules, law, tariff, the declaration, customs and the bodies | RL | See "Agent 1" | L1–L6, A4 |
| 2 | Documents, reading, transport, the file's flow, roles and money | FD | See "Agent 2" | A1–A3, A7, M1–M5 |
| 3 | Screens, seats and e-mails | PS | See "Agent 3" | A5, M6 |
| 4 | Security, data, the server, and the release and deploy system | SR | See "Agent 4" | A6, P1–P3 |
| 5 | Verifier | VF | See "Agent 5" | All |

**Agent 1: RL, rules, law, tariff, the declaration, customs and the bodies.** It covers:
1. **The legal library and the watcher:** every act a rule, check or requirement cites resolves to a library entry
   whose article says what is claimed, in the edition in force; the acts still missing (the transit declaration's form,
   Решение Коллегии ЕЭК № 73, its electronic structure № 74, Приказ Минфина № 144н; the oversized vehicle's permit);
   the watcher's sources and an unreachable source shown to the admin.
2. **The tariff and payments:** the ЕТТ against the source, specific and combined rates and their units, Russia's own
   rates (ПП № 2240), the preferences (Решение Совета ЕЭК № 8), the anti-dumping register, VAT 22 and 10 %, excise in
   the VAT's base, the recycling fee said and never estimated, the customs fee (ПП № 1637), sugar, rounding to kopecks,
   the day a rate is taken.
3. **Origin and country regimes:** each regime's certificate and its rules, the food embargo by the goods' origin, the
   country bans, re-import within three years of export (ТК ЕАЭС ст. 236), sanctions screening against Russia's lists
   only (a match is a flag).
4. **Bans, permits and controls:** Решение № 30, the veterinary, quarantine and sanitary lists (317, 318, 299), the
   technical regulations by the list's row, marking, alcohol and tobacco, medicines, radio-electronic goods; who
   obtains each, before what step.
5. **Goods in parts (TR-03):** the classification decision for goods in disassembled form (289-ФЗ ст. 16, 103, 392;
   ТК ЕАЭС ст. 117; ОПИ 2а): the list of groups and headings in `road.ts` against ст. 392 ч. 3 as in force, the term,
   the notification of planned supplies, and whether a preliminary classification decision should stand in for it.
6. **Customs value, Incoterms and currency:** ТК ЕАЭС ст. 38–40, all eleven terms, the Bank of Russia's rate and its
   day, currency control (173-ФЗ, 181-И: the УНК's threshold).
7. **The declaration (ДТ) box by box** (Решение Комиссии ТС № 257, the classifiers of Решение КТС № 378), and the
   summary specification of several invoices (TR-04) against what customs expects of it.
8. **Customs' and the bodies' desks:** what reaches each desk and when, questions to the importer's side, the look-up
   of documents by number, decisions recorded with the body's reference and never shown as Sila's.
9. **Customs signals** (`signals.ts`; `research/22_FUNCTIONAL_SPEC.md` §6.3: customs only, advisory). Every signal
   `signalsOf` raises and every finding of `valueReview`, one by one:
   1. it is a fixed rule on codes and confirmed fields, never a model's judgement (`research/21_AI_SCOPE.md`), and
      reads only what the trade confirmed;
   2. its basis: what the risk management system and customs control look at (ТК ЕАЭС гл. 45, ст. 376–378; customs
      value control under ст. 38–40 and ст. 313), read at the source; a signal with no basis in what customs checks is
      a card;
   3. its cases: false alarms and misses on real goods, origins, prices and routes (a price far above or below the
      benchmark and its source, weight against quantity, an origin claim, a document used on another file, a measure
      on the goods, a post that can't take them), and the duty at stake worked out right from the line, rate, value and
      day;
   4. the ranking (`attentionOf`, `dutyAtStake`) before and after the goods ship;
   5. who sees it: customs only, never the trade as customs' view, never another company's data in it;
   6. it advises and decides nothing: nothing in the file is held or refused because of it.
10. **Reference data:** posts and crossings by the КТО (border against inland posts, the transit to an inland post),
   LOCODE places, the production calendar 2026 and 2027.

**Agent 2: FD, documents, reading, transport, the file's flow, roles and money.** It covers:
1. **Documents.** Every document type's table (`doc-fields.ts`): what it must state, what is only asked, the document
   names from practice; the new types (contract of carriage, forwarding contract, the power of attorney to hand over
   and receive the goods, the classification decision, the notification of planned supplies) and their fields.
2. **The reader.** Wrong-as-sure must not rise (the reader gate); unsure values left for the sender only; the formats a
   sender uploads; the new types' fields.
3. **Transport and the road carriage (TR-01, TR-02):** each mode's document and who issues it; the vehicle's documents
   asked at an inland post and optional at a border post; the change of truck (КДПГ ст. 34–35; ТК ЕАЭС ст. 150): the
   contracts along the chain, the power of attorney, the onward vehicle's documents; the chain-of-carriers check on
   real names (Cyrillic and Latin, legal forms, abbreviations); what is left open (the vehicle's lease as its own row).
4. **The file's flow:** the steps and the act table against practice, who acts, what reopens a finished step,
   cancellation, the file leaving every desk once the importer records the release (bank's desk included), and every
   change during carriage the first audit listed (M2).
5. **Roles:** every action's `can*` in `policy.ts`, its button, its command in `actions.ts` and its schema in
   `server/src/core/registry.ts` agree; new commands (`setParts`, the change of truck on `setCarriage`) among them.
6. **Banks and money:** documentary credits (examined by the bank, never by Sila) and collections (presented, not
   examined); the bank's reference on every bank act; the release of documents; currency control's place in the bank's
   work.
7. **Sila's fee** («Финансы», decision В-41): off until Sila's administrator switches it on and enters Sila's company;
   the bands, the VAT line by Sila's tax system, the balance, the invoice and the УПД. Can a file be opened without its
   fee when it is on, or charged twice? Does anything charge while it is off?
8. **The packs:** each pack in `scripts/packs/` and the user account's five shipments run start to end on its stand, as
   the broker would; what Sila reads, asks, checks and fills against what the pack's documents state.

**Agent 3: PS, screens, seats and e-mails.** It covers:
1. **Screens.** Every party's screens end to end, in Russian first and English, at desktop and phone width: the
   design rules of `CLAUDE.md` (where things stand and the one thing to do, finished work in one line, badges only for
   real status, names from practice); no English leaking into Russian; numbers, dates and money in Russian format;
   failures said; pages that don't wait for ever. The new screens: the carriage question, the parts question, the
   summary specification and its download, «Финансы».
2. **E-mails and notices:** every notice in `server/test/spec/messages.json` against what is sent; both languages;
   links that work; nothing a party shouldn't read; a failed e-mail shown.
3. **Its seats** (rows 9 to 11 of `SEATS.csv`) and every seat's screens, as "Every seat" below sets out.

**Agent 4: SR, security, data, the server, and the release and deploy system.** It covers:
1. **Security:** access between roles and companies (another company's file, document or seat by id); the sandbox
   sign-in reaching only its own accounts; the test routes refused in production; uploads; injection in every field
   shown back, in PDFs and e-mails; sessions; Keycloak's realm; dependencies (`npm audit`).
2. **Data and 152-ФЗ:** where personal data is stored, what crosses the border (the reader's model, the e-mail
   provider, the chain), for how long, against the privacy notice; the driver's name now taken on the vehicle's
   documents; money in decimals end to end; Moscow time; two people at once; the ledger; retention.
3. **The server under strain:** the load job's targets (`load.yml`), every outside feed down or slow.
4. **The release and deploy system.** Its correctness and its coverage, not its taste. From the files and from the
   runs' record (`gh api repos/sila-trade/Silatraderussia/actions/runs`):
   1. **`scripts/check.sh`.** Does the lane a change touches catch what the release run's walks catch? For release runs
      12, 13, 14 and 16 (failed), would `check.sh` on the same commit have caught each failure? Say which, from their
      logs.
   2. **CI's release run (`.github/workflows/ci.yml`).** Does every job and suite the workflow's header and `README.md`
      say it runs actually run, and fail the run when it fails? Are the walks' parts a complete partition, with no test
      file in none and none in two? Does the coverage floor measure what it claims? The quick checks run on pushes to
      `main` only, and nothing is pushed to `main`: what does a push to the work branch run?
   3. **The scheduled runs.** The A–Z scenario (weekly) and the load job (nightly) run from the default branch, `main`,
      which stands at `63f140df` (18 November). What do they test, and what does the A–Z run's failure of 13 December
      mean for today's code?
   4. **How a commit reaches sila-ru.** sila-ru deploys from the work branch; commits carry `[skip render]`, and deploys
      are started through Render's API by commit. `scripts/deploy.mjs` refuses a commit without a passed release run:
      is it what deploys sila-ru, can a commit reach sila-ru without a passed release run, and what does the record of
      deploys show? Report what the system enforces against what `CLAUDE.md` and `README.md` say. A deploy the owner
      ordered is the owner's decision, not a defect.
   5. **The measurements against the claims.** Report each claim (the release run's time, the quick checks' time,
      `check.sh`'s lanes) against the record; propose only what closes a gap between them.
   6. **What a failure costs.** One failure means a full new release run. Is there any path where a fix reruns less,
      and is it safe?
   7. **The project's status pages.** `docs/NEXT-STEPS.md` §1 and `README.md` against what runs (sila-ru's kind of
      service, its database, the last release run, the fee module): a page that misstates what runs is a finding.

**Agent 5: VF, the verifier.** It starts once the four hand in, on their cards and their re-check rows:
1. It re-checks every statement of law, date and figure at its source in force.
2. It reproduces each card from its text alone, on its own database.
3. It confirms that each card's "rule beneath it" is the rule, not one symptom of it, and that its guard (where it
   proposes one) covers every case of the rule.
4. It opens every `path:line` of each card at the audited commit and confirms the function and the line are the ones
   named, and that "brought in by" names the commit that did it.
5. It marks each card confirmed, corrected (what changed) or refuted (why), and each re-check row held or not held.
   Its corrections are binding.

### Every seat

Each row of `SEATS.csv` is walked on a stand, signed in as that seat, in Russian and in English, at desktop and phone
width (390 px), on a file where that seat has work and on one where it has none. For each seat:
1. **What it sees** (`view.ts` `viewFor`): every file, document, price, bank set and message it should see, and none it
   shouldn't. Then the same by id through the API: another company's file, document, set or person, a file it has left,
   a file after release. What the screen hides and the API serves is a card.
2. **What it may do:** every command in `COMMANDS` against this seat, as a grid: the rule in `policy.ts`, the button
   on the screen, and the server's answer when the command is sent anyway. All three agree, or it is a card. A seat
   that can do what another body decides (customs' release, a body's permit, a bank's examination), or a party that
   cannot do its own part, is a card.
3. **Its desk:** where things stand and the one thing to do now, its steps in order, finished work in one line, and
   the file leaving the desk once released or cancelled.
4. **Its notices and e-mails:** each one this seat gets in `messages.json`, sent to it and to no one else, in its
   language, with a link that opens for this seat.
5. **Its account:** its company's people, settings, papers and seats; an admin adding and removing people; a member
   who cannot; a person who has left losing access at once.

The seats go to the agents by area: RL the customs, body-of-control and customs-representative seats (rows 6 to 8);
FD the importer, supplier, forwarder, carrier and bank seats (rows 1 to 5); PS Sila's operator, the people with no
account, and those who have left or are invited (rows 9 to 11). The API's answers for every seat (check 1's second
half, check 2's third column) come from one script the lead writes and SR reads: it signs in as each seat on SR's
stand and sends each command and each read by id, and writes `seat-commands.csv`. Each agent fills its rows' verdicts
and evidence.

Each auditor writes at the top of its file what it covered and what it didn't, with why. Nothing is left silently
unchecked.

## 7. Assembly (the lead)

1. **Merge.** One cause, one card. Drop «под вопросом» cards nobody confirmed. The verifier's corrections are binding;
   a refuted card is dropped. Check every figure against the card it came from.
2. **Trace.** By script, before the report: every `path:line` in every card exists at the audited commit and the
   function named is at that line; every "fails" in `FUNCTIONS.csv`, `SEATS.csv`, `seat-commands.csv`, `proof-*.csv`
   and every "not held" in `RECHECK.csv` carries a card ID that is in the register; every card is in `BACKLOG.md`
   unless refuted. A gap goes back to its agent.
3. **Screenshots.** Every card with a screen gets a screenshot from a stand, the place of the error outlined in red.
4. **The report's sections:**
   1. что заявлено сделанным после первого аудита и держится;
   2. что вернулось или исправлено на примере, а не в правиле;
   3. страны, происхождение и товары: запреты и разрешения;
   4. тариф, платежи и таможенная стоимость;
   5. документы и чтение;
   6. перевозка и транспортные документы;
   7. декларация;
   8. ход досье и роли;
   9. таможня, органы контроля и сигналы для таможни;
   10. банки и деньги, плата Sila включительно;
   11. письма и уведомления;
   12. экраны: доказанные и нет;
   13. сервер, данные и безопасность;
   14. система выпуска и поставки;
   15. пакеты и реальные поставки;
   16. идеи замечаний таможенного специалиста: каждый вид случая по видам транспорта;
   17. каждое место: что видит, что может и чего не может, его стол и его уведомления.
5. **The backlog.** One ordered list of everything still open (`BACKLOG.md`): the first audit's cards not held, the
   open items of `NEXT-STEPS.md` (TR-01 to TR-04 among them) and the new cards. Order it by severity, then the trade
   flow before the desks, then what unblocks the most. Each item gets one plain line, its IDs, its size (S, M or L),
   the rule to fix, and what it waits on.

## 8. What you hand back (not PDFs)

In `docs/build/audit/<date>/` (the day the audit starts), committed with `[skip render]` on a branch of its own
(`audit/ru-2-<date>`), pushed; the owner decides where it goes. The language of the deliverables is Russian, as the
first audit's was; code, paths and commands stay as they are.

1. **`REPORT.html`, the report:** one self-contained page with the screenshots inside it, searchable and filtered by
   section and severity, in plain language. It holds:
   1. **the cover:** the commit audited and what sila-ru ran that day (`/api/health`); problems by severity; claims
      re-checked, held and not held; the first audit's proofs that now pass and that still fail; the function
      inventory's verdicts by kind (works, fails, not built, out of scope); the seats walked and their verdicts;
      capabilities newly proved on screen and at
      phone width; what was left out;
   2. **in short:** the main conclusion, and what works, with what it was checked against;
   3. **the severities,** and a table of sections by severity;
   4. **a glossary** of every term and abbreviation the cards use;
   5. **what to fix first:** a numbered list, each item one problem in a sentence, what it threatens, the rule and the
      IDs;
   6. **tables** by document, by ДТ box, by body of control, by customs signal, by seat (with each seat's grid of
      commands: the rule, the button, the server's answer), for the ideas behind the review (each idea by mode:
      checked, holds, cards), and for the release system;
   7. **the full list by section,** linking to the cards;
   8. **the cards;**
   9. **the questions for the owner:** only the owner's own decisions (scope, money, plan, the company's documents);
      questions of law and practice the audit settles itself and records its basis.
2. **`FINDINGS.md`, for the developers:** per finding, the steps to reproduce, every `file:line`, the rule, the fix and
   the guard, in the order to fix them, grouped by the function they change.
3. **`REGISTER.csv`:** `id`, `reopens`, `severity`, `section`, `title`, `where`, `rule`, `function`, `code` (every
   `path:line` at the audited commit), `brought_in_by`, `basis`, `confidence`, `verdict`, `fix`, `guard`, `repro`,
   `done_when`, and three left blank for the developers: `status` (сделано, частично, ждёт, не будет), `fixed_in`
   (the commit), `note`. Their next account of what they did is this file filled in, not a document of its own.
   **`BY-FILE.csv`:** `path`, `function`, the card IDs that touch it, so a developer opening a file sees every card on
   it.
4. **`RECHECK.csv`:** every claim with its verdict and why it holds or doesn't.
   **`FUNCTIONS.csv`:** every function of the platform with its verdict and evidence.
   **`SEATS.csv`:** every seat with its verdict and evidence, and `seat-commands.csv`: each seat by each command
   (the rule, the button, the server's answer).
5. **`proof-*.csv`:** each capability walked, with its result.
6. **`BACKLOG.md`.**
7. **`repro/`:** the reproductions, outside every suite. Guards are proposed in the cards, not written into the
   suites.

## 9. The quality bar

1. No statement about the law without its source, the edition in force, and whether the copy is official.
2. No figure made up in the retelling: every number checked against what it came from.
3. The consequence for a company is only what follows from the norm. "May" never becomes "will".
4. Every card names the one rule beneath it, and a fix a developer can make at that rule without asking.
5. No card proposes a test of one example. A guard is proposed only for a rule without one, and covers every case.
6. Every card is reproduced by the verifier from its text alone.
7. Every "held" in the re-check says why it holds at the rule.
8. Good things are recorded too.
9. The report speaks to the owner plainly: short sentences, no jargon, no em dashes.
10. Every row of `FUNCTIONS.csv` has a verdict; nothing is checked by sample and called covered.
11. Every row of `SEATS.csv` is walked signed in as that seat; no seat is judged from another's screens.
12. Every defect is a card with its ID, its code at the audited commit and what is true when it is fixed; the trace
    script of section 7 passes.
13. Nothing touched outside the local stands.

---

## Appendix A: the owner's decisions (not defects; list each once under "what was left out" where it bears on a card)

1. **Bans are said, never held.** The food embargo, prohibited goods and a body's ban are told to every party; the
   broker may still approve, and customs and the bodies decide (6 December: «мы не блокируем никаких ввозов»).
2. **A declaration's registration number:** only its form is checked.
3. **Departure and arrival dates** are the parties' own.
4. **Cancelling a file** doesn't wait for the money paid abroad to be accounted for.
5. **Sanctions: Russia's lists only** (115-ФЗ ст. 6, 7.5; ПП № 851). A match is a flag, never a hold.
6. **The eBL is Sila's internal record** between the file's parties (`EBL=on`, 7 December); its standing as a Russian
   electronic bill waits on the owner (CF-06), and exchange with other platforms is set aside.
7. **Customs transit:** through Russia to another member state is built (RL-04); the transit declaration's own form
   and its electronic structure wait on the acts being read into the library (Решения Коллегии ЕЭК № 73, № 74, Приказ
   Минфина № 144н). Partial shipments stay parked.
8. **Out of scope for now:** filing the declaration into the FCS's systems (brokers file from Sila's sheet in their own
   certified software) and the bodies' own connections.
9. **Sila's fee** is built and off until Sila's administrator switches it on in «Финансы» (owner, 8 December: from
   launch, ready as plug and play). Sila's Russian company is not registered yet.
10. **Sandbox test accounts** and switching between them are intentional.
11. **Preliminary information** is shown by road. By sea, air and rail it is the carrier's filing, and the file says
    nothing of it.
12. **Excise** is estimated by the Tax Code's rates and is in the VAT's base; **the recycling fee** is said where the
    goods carry it, never estimated (В-04).
13. **AI only reads uploads into fields.** Every check is a fixed rule, and only the sender confirms what was read with
    low confidence.
14. **Decisions stay with their owners.** Sila carries the request and records the decision with the body's reference.
15. **A released file leaves every desk** once the importer records the release, the bank's included (14 December).
16. **Two repositories, neither the main one:** the developers work in their own; each takes the other's fixes
    (8 December). The audit reads only this repository.
17. **A deploy to sila-ru** is made on the owner's word, commit by commit.

## Appendix B: known and waiting (report only where the product claims otherwise, or it is worse than recorded)

- **Waiting on Russian hosting:** AR-08, AR-10, AR-11 (hosting side), PP-04, PP-10, SEC-13.
- **Waiting on reach from Russia:** RD-10 (the reader on Russian hosting), RF-06 (the watcher's Russian sites), RF-07
  (the Russian registers).
- **The reader:** HEIC and perspective correction.
- **Screening:** the МВК's freezing decisions only through Rosfinmonitoring's personal account; ИНН matching.
- **The rules core's tidy-ups C2–C6:** the hand-written file notices onto the act table; visibility, participants,
  readiness by arrival, the declaration from facts.
- **Not yet walked:** the MR3 configurations.
- **TR-01 to TR-04's open items** (`docs/NEXT-STEPS.md`): the vehicle's lease as its own row; the oversized vehicle's
  permit cited from its own act; the consignments of one machine linked across files; the preliminary classification
  decision as an alternative; the summary specification's electronic form.
- **NEXT-STEPS §5's open list** and **README's open decisions** (signatures, the pre-arrival check, hosting, VAT at
  10 % on the rows named in part, the VAT exemptions of ПП № 1816 and 1042, each post's own time zone).

## Appendix C: commands

```sh
git rev-parse HEAD                                    # the commit audited
bash scripts/check.sh --all --db                      # the baseline, once
(cd server && npx vitest run test/zz-audit --maxWorkers=1)   # the first audit's proofs, once
npx tsx server/scripts/sim/corpus.ts --rescore        # the reader gate
node server/scripts/test.mjs core <file>              # one test file, to reproduce
node server/scripts/check-home.mjs                    # nothing of another market
git log --oneline 971700ce..HEAD                      # what changed since the first audit
git log --oneline --grep "<card id>"                  # the commit that closed a card
git log -S "<code>" --oneline -- <path>               # the commit that brought a line in
git blame -L <line>,<line> <commit> -- <path>         # who last changed a line at the audited commit
gh api "repos/sila-trade/Silatraderussia/actions/runs?per_page=30"   # CI's record, read only
curl -s https://sila-ru.onrender.com/api/health       # what sila-ru runs; nothing else on it
```
