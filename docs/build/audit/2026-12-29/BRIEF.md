# The third audit: what every agent of it keeps to

The prompt is `docs/build/audit/AUDIT-PROMPT-3.md`; read it whole before starting. The commit audited is the head of
`claude/happy-euler-oet404` on 29 December 2026, `e1c14a69` (product code the same as `de7e3977`, live on sila-ru).
The team and who takes what is its section 5.1. The lead (the session that launched you) builds the crawl of every
surface, the count of every function and the baseline, and assembles the report.

## Never
- commit, push, merge or change a branch; change anything in the product (`web/`, `server/`, `infra/`, `contracts/`,
  `scripts/`); write outside your own output folder and your own stand folder;
- touch the hosted platform: no Render, no Neon, no deploy, no CI started, nothing on sila-ru beyond
  `GET https://sila-ru.onrender.com/api/health`; never read `~/.sila-secrets.env` or any key;
- change the cloud environment, message or stop other sessions, or start agents, workflows or sessions of your own;
- print a password, key or token in any output; send mail anywhere but the log (`MAIL_TRANSPORT=log`, `@example.com`);
- stop a process you didn't start.

## Your stand (section 9 of the prompt)
PostgreSQL 16 runs on `127.0.0.1:5432` (user `postgres`, through `su postgres -c psql`); create your own role and
databases. Docker runs, with `postgres:16` and `quay.io/keycloak/keycloak:26.8.0` pulled. Build your stand from
`git archive e1c14a69` in your stand folder (link `node_modules` from `/home/user/Silatraderussia` rather than
installing), the screens built in live mode, the server with `SANDBOX=on`, `TEST_ROUTES=true`, `MAIL_TRANSPORT=log`,
chain anchoring off, the eBL off. Seed it with `server/scripts/seed.ts`. The second audit did the same:
`docs/build/audit/2026-12-14/agents/PS.md` "Стенд", and its `repro/` scripts. Use only your own ports, database names
and container name:

| Agent | Folder | Server port | Keycloak (name, port) | Databases |
|---|---|---|---|---|
| Lead | `LEAD` | 8200 | `keycloak-lead`, 8280 | `sila_stand_lead`, `sila_test_lead` |
| Law and money | `LM` | 8201 | `keycloak-lm`, 8281 | `sila_stand_lm`, `sila_test_lm` |
| Trade flow | `TF` | 8202 | `keycloak-tf`, 8282 | `sila_stand_tf`, `sila_test_tf` |
| Broker, customs, bodies | `BC` | 8203 | `keycloak-bc`, 8283 | `sila_stand_bc`, `sila_test_bc` |
| Each user's Sila | `US` | 8204 | `keycloak-us`, 8284 | `sila_stand_us`, `sila_test_us` |
| Behind the screens | `BS` | 8205 | `keycloak-bs`, 8285 | `sila_stand_bs`, `sila_test_bs` |
| Verifier | `VF` | 8206 | `keycloak-vf`, 8286 | `sila_stand_vf`, `sila_test_vf` |

Stand folder: `/tmp/claude-0/s/147744282917/scratchpad/audit3/<Folder>/`. Output folder:
`/home/user/Silatraderussia/docs/build/audit/2026-12-29/agents/<Folder>/`. Stop your stand's server and container when
you hand in.

## What you hand in, in your output folder
- `FINDINGS.md`: at the top, what you covered and what you didn't, with why; then your cards (section 10 of the
  prompt, in Russian, IDs `<Folder>-01` onwards), most severe first;
- `PRACTICE-<Folder>.md` where you write practice (round 1): sources dated, each step as section 3.2 asks;
- `QUESTIONS.md`: questions for the owner and for practitioners (section 11 items 9 and 10);
- `PROPOSALS.csv` where you propose a change to what a user meets (keep, merge, remove, move, add, rename: section 8.3),
  one row each: `id,user,where,what_they_meet,proposal,reason,saves,screenshot`;
- `REGISTER-<Folder>.csv`: one row per card, every field of section 10;
- `repro/` and `shots/`: what reproduces each card, and the screenshots (a defect outlined in red).

Your final message to the lead is short: what you covered, the count of cards by severity, the three that matter most,
and what you couldn't reach.
