# The A–Z audit: what every workstream keeps to

The prompt is `docs/build/audit/AUDIT-PROMPT-A-Z.md`; read it whole before starting. The commit audited is `14ab72ff`,
the one the hosted sandbox runs (`BASELINE.md`); the branch head is `82383a99` (the prompt and the packs only). The lead
is the session that launched you. Scratch folder of the lead: `AZ=/tmp/claude-0/s/147744282917/scratchpad/az`.

## Never
- commit, push, merge or change a branch; change anything in the repository; write outside your run folder
  (`$AZ/runs/<ws>/`) and your output folder (`docs/build/audit/2027-01-02-a-z/agents/<ws>/`);
- Production, a deploy, Render, Neon, GitHub Actions, a setting changed; `/api/test/*`, «Начать сначала», a ban or rule
  published or the fee switched on the hosted sandbox; the owner's demo companies and their files (the prompt, "Where");
- change the cloud environment, message or stop other sessions, or start agents, workflows or sessions of your own;
- print a password, key, token or code in any output; read `~/.sila-secrets.env`; stop a process you didn't start.

## Your run folder, stand and ports
`$AZ/runs/<ws>/` holds your packs (`packs/<pack>/`, printed with your own companies: `COMPANIES.md`), your step log,
mail and shots while you work; copy what you hand in to your output folder at the end.

| ws | Local server | Keycloak (container, port) | Database | Browser driver | Addresses | Packs |
|---|---|---|---|---|---|---|
| t1 | 8211 | `keycloak-az-t1`, 8311 | `sila_az_t1` | 9411 | `*@t1.az.test` | ru-01-05 |
| t2 | 8212 | `keycloak-az-t2`, 8312 | `sila_az_t2` | 9412 | `*@t2.az.test` | ru-01-05, ru-06-10, ru-11-16, ru-17-18 |
| t3 | 8213 | `keycloak-az-t3`, 8313 | `sila_az_t3` | 9413 | `*@t3.az.test` | ru-01-05, ru-06-10, ru-11-16, user-6-10 |
| t4 | 8214 | `keycloak-az-t4`, 8314 | `sila_az_t4` | 9414 | `*@t4.az.test` | ru-01-05, ru-06-10, ru-11-16, user-6-10 |
| t5 | 8215 | `keycloak-az-t5`, 8315 | `sila_az_t5` | 9415 | `*@t5.az.test` | ru-06-10, ru-11-16, user-6-10, demo-3 (broker set) |
| t6 | 8216 | `keycloak-az-t6`, 8316 | `sila_az_t6` | 9416 | `*@t6.az.test` | (none) |
| t7 | 8217 | `keycloak-az-t7`, 8317 | `sila_az_t7` | 9417 | `*@t7.az.test` | ru-01-05, ru-06-10, ru-11-16 |
| t8 | 8218 | `keycloak-az-t8`, 8318 | `sila_az_t8` | 9418 | `*@t8.az.test` | (API-built files) |
| t9 | 8220 | `keycloak-az-t9`, 8320 | `sila_az_t9` | 9420 | `*@t9.az.test` | ru-01-05, ru-11-16, ru-17-18 |
| vf | 8219 | `keycloak-az-vf`, 8319 | `sila_az_vf` | 9419 | `*@vf.az.test` | any |

- **The stand** (`$AZ/stand.sh <ws> up|down|reset|status`): the tree at `14ab72ff` in `$AZ/app` (shared, read-only: never
  edit it), the screens built live, the server with `SANDBOX=on`, `TEST_ROUTES=true`, `MAIL_TRANSPORT=log`, `EBL=off`,
  `SCREENING=on`, no chain, seeded with the demo scenario, and a Sila staff seat of its own. Its test secrets are in
  `$AZ/stands/<ws>/secrets.env` (mode 600: load with `set -a; . $AZ/stands/<ws>/secrets.env; set +a`, never print):
  `STAFF_EMAIL`/`STAFF_PASSWORD` (Sila's staff), `FIXTURE_PASSWORD` (the demo people), `TEST_ROUTES_SECRET` (header
  `x-sila-test` for `/api/test/*`, locally only). `reset` gives a fresh database and Keycloak.
- **Memory:** a stand takes about 2.5 GB with its browser; the machine has 15. At most four stands up at once: bring
  yours up for the local steps and `down` when you go back to the hosted sandbox.
- **The browser** (`node $AZ/drive.cjs <ws> <base url>` in the background, then `$AZ/do.sh <ws> < snippet.js`): one
  Chromium, a context per party (`party(who, {lang})`), `go(who, path)`, `text(who)` (the window's words, dialogs
  included), `shot(who, name)` (only for a window in `CHANGED-WINDOWS.md`), `signIn(who, email, password)` (Keycloak),
  `api(who, command, args)` (a command as that party), `mail(to)` (the local stand's mail log). Base url: the hosted
  sandbox `https://sila-ru.onrender.com`, or your stand's `http://localhost:82NN`.
- **E-mail:** no real inboxes. Every address is your own on `.test` (`t3-importer@t3.az.test`); your stand keeps every
  e-mail with its links: `mail(to)` in the driver, or `GET /api/test/mail?to=<address>` with the `x-sila-test` header.
  Keep each in `mail/` as read.
- **Sila's staff:** your stand's own staff seat (`STAFF_EMAIL`), only on your own companies. The hosted sandbox is the
  lead's, read only: you never sign in there.

## The five agents
The prompt's "This run: five agents" says what each carries. Your stand is the one named there (its row in the table
above: ports, database, packs printed with that stand's companies); you write to `agents/a<N>/` and your run folder is
`$AZ/runs/<stand>/`. a1 to a4 start together; the t1 stand is already up. a5 works by script first and brings its stand
up only for the volume step, once another agent has put its stand `down` (at most four stands up at once). The lead
verifies every критично and высокая card after you hand in.

## What you hand in
In `docs/build/audit/2027-01-02-a-z/agents/a<N>/`, as the prompt's "What to hand back" says: `FINDINGS.md`,
`REGISTER-<ws>.csv`, `STEPS-<ws>.csv`, `shots/` (only the changed windows), `mail/`, `repro/`; t6 to t9 their tables.
Your last message to the lead is short: what you covered and didn't, the cards by severity, the three that matter most.
