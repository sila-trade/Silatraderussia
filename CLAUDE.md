# Sila (Russia)

Sila is a trade-document and customs platform: a shipment's documents, their checks, the declaration, customs' and the
agencies' review before arrival, title and trade finance, in one place. This repository is the Russian platform: its
rules, tariff (ТН ВЭД ЕАЭС), laws (ТК ЕАЭС and Russia's), bodies, customs posts, money, examples and tests are Russia's
and the EAEU's, and nothing else. `scripts/check.sh` fails a commit that names another market's bodies, laws, places or
money anywhere in the repository (`server/scripts/check-home.mjs`). `README.md` says what each part is and where it
lives.

## Principles
- give value before asking anyone to change or pay;
- complement incumbent systems until asked to replace them;
- every flow leaves verified data behind;
- government-grade from day one (security, in-country hosting, audit, the country's own language first);
- mode- and origin-agnostic;
- decisions stay with whoever owns them: Sila never shows itself, or anyone working in it, granting what another body
  decides in its own system (customs, the agencies, banks, carriers). Sila carries the request and records the decision
  with that body's reference. Follow the rules that govern each step for who acts (a credit's documents are examined; a
  collection's are only presented);
- AI only reads uploads into fields, and reads a change at a source of law for Sila's reviewer, who confirms or rejects it
  (`research/21_AI_SCOPE.md`). Every check, signal and suggestion is a fixed rule on
  codes and confirmed fields, and only the sender confirms or corrects what Sila read with low confidence.

## Working rules
- **One function per fact** (`docs/build/FACTS-PLAN.md`): every fact about a file is one function in the rules core
  (`web/src/lib/sila`), and every rule, step, screen and e-mail reads it. The guards in `scripts/check.sh` fail a
  commit that works a fact out again by hand.
- **One sentence per meaning** (`docs/build/WORDING-ARCHITECTURE.md`): every sentence is one entry in the message
  catalogue (`web/src/lib/sila/msg-catalogue.ts`), in every language the product speaks.
- **One table per document type** (`web/src/lib/sila/doc-fields.ts`): the form, the reader, the checks and the pages
  are built from it.
- **One test per fact.** A fact function has one test of its outcomes; never another reaching the same fact through a
  walk, a screen or an e-mail, and never a test per finding. The walks check the order of the steps and who acts. The
  reader has one gate, its simulated documents (`server/test/reader-simulated.test.ts`): a reader fix shows there as
  more fields right or fewer wrong as sure, kept with `npx tsx server/scripts/sim/corpus.ts --rescore`.
- **Test what the change touches.** `bash scripts/check.sh` before a commit: types, lint of changed files, the guards,
  and only the lane the change touches (the rules core or the server, the reader, the test files changed; beside it the
  web build when a screen changed and the realm's checks when `infra/keycloak` did; `--all` for
  the whole core lane, `--db` when server or database code changed). Never run every suite, never chase a failure in a
  suite the change doesn't reach (name it and move on), and don't rerun what already passed on the same code. The full
  set (every walk, the live suites, the contracts) runs in CI's release run (`.github/workflows/ci.yml`, Run workflow).
- **Every way of opening or running a file is walked before it is a screen**: a new choice is a walk dimension or turn
  in `server/test/journeys.test.ts` (the guard "every choice at the opening is walked" fails a new opening field
  otherwise), so who acts, who is told and what the server lets in are checked on it (`docs/build/CONSOLIDATION.md`).
- **Every deploy updates `docs/NEXT-STEPS.md` §1 "What runs where"**: the commit, the day, what changed in where it
  runs; `/api/health` names the commit a server runs.
- Every action in `web/src/lib/sila/actions.ts` checks who may take it in `web/src/lib/sila/policy.ts`, and its
  button reads the same rule; a new action gets its rule there too.

## Repo map
- `web/`: the Next.js front end and the rules core (`web/src/lib/sila`: facts, rules, plans, words, page models).
- `server/`: the API, the database, sign-in (Keycloak), the reader, e-mail, PDFs, the evidence ledger.
- `contracts/`: the evidence ledger's contracts.
- `infra/`: Keycloak realm, the production stack (Docker Compose), ClamAV.
- `research/`: the CargoX study, the platform's functions (`21_AI_SCOPE.md`, `22_FUNCTIONAL_SPEC.md`) and the Russian
  market notes (`notes/15_ext_russia_market.md`).
- `docs/`: architecture (`architecture/`), decisions (`adr/`), the build rules (`build/`).
- `scripts/`: `check.sh`, the law and tariff compilers (`law/`, `tariff/`).
- `brand/`: logo, films, and the Russian business plan (`deck/Sila-Business-Plan-RU.pdf`, source `deck/build_plan_ru.py`).

## Design
A working product, not a slide deck. One light theme everywhere; never dark screens.
- Type: one sans family (Inter). Headings are sentence case and semibold: no serif display faces, no all-caps, no
  italics for emphasis.
- A screen leads with where things stand and the one thing to do now. Finished work collapses to one line (who, when,
  the reference); lists show what needs attention, the rest opens on demand. A job with an order is a step list.
- Names come from practice: every process, act and document carries the name the trade and its rules use (UCP 600,
  URC 522, Incoterms, the carriers' and agencies' own documents, the customs code), never a coined name.
- Badges only for real status (checked, overdue, released). Icons: plain line icons (lucide).
