# Baseline of the third audit, 29 December 2026

Commit `e1c14a69` (product code the same as `de7e3977`, live on sila-ru). Run on this machine: PostgreSQL 16 local,
Keycloak 26.8.0 in a container (realm `sila_test`), database `sila_test_lead`.

| Stage | Result |
|---|---|
| Types and lint, every guard (`bash scripts/check.sh --all --db`) | ok: wording, facts (17 importer-hand, 15 hand-asks, 0 hand-desks, 2 first-picked; fewer than recorded), reads, home, screens |
| Core lane | passed: 362 files (5 skipped), 3 111 tests (2 020 skipped), 1 006 s |
| Database lane | first run failed (60 tests), from the stand: Keycloak was started with `SILA_PUBLIC_URL` other than the tests' `http://localhost:8080`, so its sign-in pages answered 400. Restarted with the tests' address: 77 files passed (1 skipped), 705 tests (9 skipped) |
| The reader's gate (`server/test/reader-simulated.test.ts`) | passed, inside the core lane; `corpus.ts --rescore` not run (it rewrites the kept scores) |
| The second audit's reproductions (`docs/build/audit/2026-12-14/repro/*/*.test.ts`, 22 files, 39 tests, run on a clean copy of the commit) | 15 files and 22 tests pass. 7 files and 17 tests fail, all for one reason: they open a file without saying what the goods are under a code whose documents the code alone doesn't settle, a question added after they were written (`refuse.ts` "Say what the goods are…", from `createShipment`). Stale fixtures, not a regression; the facts they test are covered by the agents' cases |
| Function inventory (`FUNCTIONS.csv`, by script) | 1 240 rows: 478 notices, 279 commands, 114 document types, 112 server routes, 87 pages, 54 checklist rules, 43 checks, 25 spec claims, 15 settings, 11 jobs, 7 signals, 6 PDFs, 6 switches, 3 e-mail templates. 94 commands have no row in `COMMAND_DESKS`; 174 have no rule named `can<Command>` in `policy.ts` (whether each is a gap is judged by the agents) |
