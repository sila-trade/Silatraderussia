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

| ws | Local server | Keycloak (container, port) | Database | Browser driver | Inboxes | Packs |
|---|---|---|---|---|---|---|
| t1 | 8211 | `keycloak-az-t1`, 8311 | `sila_az_t1` | 9411 | t1-importer, t1-broker, t1-colleague, t1-supplier, t1-officer | ru-01-05 |
| t2 | 8212 | `keycloak-az-t2`, 8312 | `sila_az_t2` | 9412 | t2-broker, t2-client, t2-colleague | ru-01-05, ru-06-10, ru-11-16, ru-17-18 |
| t3 | 8213 | `keycloak-az-t3`, 8313 | `sila_az_t3` | 9413 | t3-importer, t3-supplier, t3-forwarder, t3-line | ru-01-05, ru-06-10, ru-11-16, user-6-10 |
| t4 | 8214 | `keycloak-az-t4`, 8314 | `sila_az_t4` | 9414 | t4-importer, t4-supplier, t4-bank | ru-01-05, ru-06-10, ru-11-16, user-6-10 |
| t5 | 8215 | `keycloak-az-t5`, 8315 | `sila_az_t5` | 9415 | t5-importer, t5-supplier, t5-officer, t5-client | ru-06-10, ru-11-16, user-6-10, demo-3 (broker set) |
| t6 | 8216 | `keycloak-az-t6`, 8316 | `sila_az_t6` | 9416 | (no e-mail) | (none) |
| t7 | 8217 | `keycloak-az-t7`, 8317 | `sila_az_t7` | 9417 | t7-importer, t7-broker, t7-officer | ru-01-05, ru-06-10, ru-11-16 |
| t8 | 8218 | `keycloak-az-t8`, 8318 | `sila_az_t8` | 9418 | `.example` only on the hosted sandbox | (API-built files) |
| vf | 8219 | `keycloak-az-vf`, 8319 | `sila_az_vf` | 9419 | ask the lead | any |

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
- **Inboxes** (`node $AZ/inbox.cjs addr|list|read|wait <name> …`): real mailboxes, public and kept about an hour; read
  each e-mail soon after it is sent and keep it in `mail/`. They reach mail from the hosted sandbox only once the owner
  has put their addresses on `SANDBOX_MAIL_TO`: until then use the mail view and «Скопировать ссылку» (the prompt,
  "Where").
- **Sila's staff on the hosted sandbox:** the seat the owner names for the run, used only on the audit's own companies,
  through the lead (ask: «проверить компанию …», «добавить сотрудника таможни …»), never a shared login.

## The waves
The hosted sandbox carries at most five workstreams at once. First wave: t1, t2, t3, t4, t5. Second wave, as the first
hands in: t6, t7, t8. Then the verifier, on every критично and высокая card.

## What you hand in
In `docs/build/audit/2027-01-02-a-z/agents/<ws>/`, as the prompt's "What to hand back" says: `FINDINGS.md`,
`REGISTER-<ws>.csv`, `STEPS-<ws>.csv`, `shots/` (only the changed windows), `mail/`, `repro/`; t6, t7 and t8 their tables.
Your last message to the lead is short: what you covered and didn't, the cards by severity, the three that matter most.
