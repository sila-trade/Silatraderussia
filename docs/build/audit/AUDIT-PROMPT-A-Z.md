# A to Z audit of the Russian platform on local stands at the commit its hosted sandbox runs: every step, what Sila does now against what it should do

**Run <N> (<day>).** Sandbox commit at the start: `<commit from /api/health>`; branch head: `<git rev-parse HEAD of
claude/happy-euler-oet404>`. The lead fills these in before any agent starts.

The owner (1 January 2027): "test everything as if we are launching the platform". The platform is the subject, not the
public site: the marketing pages are out of scope, and only the pages a user passes through to get in (sign-in,
registration, the terms they accept) are in. Every party, every window, every e-mail, by hand in a real browser, from
the first visit to the release mark and the file closed, with every e-mail read from the stand's mail log.

The lead reviews every finding against the owner's decisions (below and `docs/build/audit/2026-12-29/OWNER-ANSWERS.md`)
before anything is fixed: report what you see, quote it, and quote the rule you judge it by.

## The job
Go through Sila as real Russian importers, customs representatives (таможенные представители) and their
counterparties would: the supplier abroad, the forwarder, the shipping line and its agent at the port, the banks, the
customs officers at the post. From the first visit through registration, Sila's check of the company's papers, the
company and its people, brokers and their clients, money, and every file from the new-shipment form to the declaration
approved for filing, recorded as filed, «Выпущено» with its day, and the file closed; customs' windows; and Sila's own
admin. At every step write two things:
- **what Sila does now:** what the screen shows (quoted), who acts, what is asked of whom, what each party is told and
  mailed (quoted);
- **what it should do:** by the law in force (ТК ЕАЭС, 289-ФЗ, the Commission's decisions, Russia's acts), by Russian
  import practice, by the trade's rules (UCP 600, URC 522, ISBP 821, Incoterms 2020, CMR, СМГС, the Hague-Visby Rules as
  КТМ РФ takes them, the Montreal Convention), and by Sila's own rules (`CLAUDE.md`).
  The practice, dated, and the expected walk of each set-up row are in `docs/build/PRACTICE.md` (§9 the walks, §10
  the go/no-go criteria): a step's "should do" starts there and `TRADE-FLOWS.md`, and a card that departs from them
  says why, with a newer dated source.

A step where the two agree is a pass, one line naming what was seen. A step where they differ is a finding. A step
where Russian practice needs something Sila doesn't have is a **gap** (`Вид: нет`): what practice needs, where Sila
falls short; never described as a feature of the product.

**Scope limits.**
- Filing into the FCS's systems is out of scope: the broker files the ДТ in its own software from Sila's declaration
  sheet (проект декларации). What happens in ЕАИС after filing (registration, risk profiles, inspection, payment,
  release) is customs' own; Sila records only what the parties mark («Подана», the ДТ number, «Выпущено» and the day).
  Don't log the chain after filing as missing.
- The bodies of control (Россельхознадзор and Роспотребнадзор have desks in code: `web/src/lib/sila/law.ts` `DESKS`,
  seed orgs `rsn`, `rpn`) are off on every server (`web/src/lib/sila/env.ts` `agenciesOn()` is never set by the server):
  no file reaches a body. What the law asks of the trader for them (permits, certificates, state registration) stays as
  documents on the file. Their desks are read through their page models by script (t7), not on screen.
- The public site's marketing pages, `/show` and `/analytics` are out. `/verify` was deleted (BC-06): it must stay gone.

## Rules of the run
- **No design or workflow changes.** A finding that would change a step, a screen's structure or who does what is a
  short proposal for the owner, never built. What the owner removed (`docs/build/SCREENS-LOCK.md`, guarded by
  `server/scripts/check-screens.mjs`) is never proposed again.
- **Bugs, wording (Russian and English), wrong names, broken plumbing:** logged; the lead fixes them at their rule.
- **Every check is a fixed rule** on codes and confirmed fields. AI only reads uploads into fields and reads a change at
  a source of law for Sila's reviewer (`research/21_AI_SCOPE.md`). Note what the reader misreads, and correct it as the
  sender would; a field read wrong and marked as sure is a finding, one read wrong and sent to the sender to confirm is
  not.
- **Don't stop at a blocker:** log it, work around it if a real company could, else go on with the next step.
- **Pictures only of what changed since the owner approved the screens.** The windows were approved up to `94660a28`
  (1 January 2027: the owner's screen comments held by the formulas; `docs/build/SCREENS-LOCK.md`). Every other window
  is read, not pictured: its words from the page (`innerText` of `main`, the dialogs, the e-mail's text), quoted. The
  windows changed since (`CHANGED-WINDOWS.md`, below) are pictured at 1360 px by the agent at the step where it meets
  them, the file named in the step log's `shot` column; the agent doesn't judge the picture. The lead opens every one,
  beside the approved build's picture of the same window, and a change the owner didn't decide is a finding. What the
  owner removed stays checked by `server/scripts/check-screens.mjs`.
- **The law only at its source, in the edition in force on the step's day.** Russia's acts: pravo.gov.ru
  (actual.pravo.gov.ru for the wording in force, publication.pravo.gov.ru for the official publication). The EAEU's:
  docs.eaeunion.org (legal portal) and eec.eaeunion.org (the Commission's lists, the ЕТТ, the technical regulations).
  The FCS: customs.gov.ru. The Bank of Russia: cbr.ru. The bodies' own sites (fsvps.gov.ru, rospotrebnadzor.ru,
  fsa.gov.ru). consultant.ru and garant.ru are unofficial copies: usable to find a text, never the only basis. Sila's
  library (`web/public/law/<id>.json`: 271 texts, each with `source.url`, `official`, `sha256`, `read`; amendments in
  `web/public/law/amendments/`) says where its copy came from; a "should be" resting on it says so, and one whose source
  can't be found is «под вопросом». The acts the run leans on most: ТК ЕАЭС (`eaeu-customs-code`), 289-ФЗ
  (`ru-fz-289-2018`), 173-ФЗ on currency control (`ru-fz-173-2003`) with the Bank of Russia's Instruction 181-И
  (`ru-cbr-181i`), Решение Комиссии ТС № 257 on the ДТ's form and how it is filled (`cu-257-2010`), Решение Коллегии ЕЭК
  № 160 on the ДТС (`eec-160-2018`), the ЕТТ (Решение Совета ЕЭК № 80, `eec-80-2021`), Решение Коллегии ЕЭК № 30 on
  bans and permits (`eec-30-2015-current`), the lists of Решения КТС № 317, 318 and 299, the technical regulations
  (`tr-ts-*`, `tr-eaeu-*`), the Civil Code (`ru-gk-1`, `ru-gk-2`, `ru-gk-4`), 63-ФЗ on e-signatures (`ru-fz-63-2011`),
  152-ФЗ on personal data (`ru-fz-152-2006`), 115-ФЗ (`ru-fz-115-2001`), the Tax Code part two (`ru-nk-2`), КоАП гл. 16
  (`ru-koap-16`), КТМ РФ (`ru-ktm`), CMR (`cmr-1956`), СМГС (`smgs`), Montreal (`montreal-1999`). The trade's rules the
  ICC sells (UCP 600, URC 522, ISBP 821, Incoterms 2020, eUCP) are cited by article, not held.
- **Practice is dated.** A practice source older than 2024 is checked against a newer one; each names its day. Practice
  is not the law: a card says which it rests on.
- **One finding, one defect.** Two causes are two findings; one cause seen in several places is one finding naming every
  place. Name the rule beneath it (the one function whose answer is wrong, `CLAUDE.md` "One function per fact"), not
  only the symptom.
- **Sweep the class.** A finding on one tariff line, one document, one rule or one party is also run by script over
  every case of its kind (every tariff line, every row of the list, every party, every mode), and the card gives the
  count and the list: the real shipments' run found a household row asked on code alone, and the script found 469
  lines; a railway row, and it found 336. The sweep is added to the step's own check by hand, never in its place.
- **Every sentence is a catalogue message.** A sentence on a screen, in an e-mail or a PDF that no entry of
  `web/src/lib/sila/msg-catalogue.ts`, of the UI tables (`web/src/lib/sila/*-ui.ts`) or of a refusal's pair in
  `web/src/lib/sila/actions.ts` (`need(…, "<code>", "<en>", "<ru>")`) produces is itself a finding (text written by hand
  in a screen). Keycloak's pages read the realm's theme (`infra/keycloak`).
- **No invented numbers.** An amount is worked from the line, the rate, the value and the day, or not given. A
  consequence goes only as far as the norm says: "may" stays "may".

## Settled: not defects
The owner's decisions. A step that does something other than these is a finding; a decision that practice shows to be
costly is a question for the owner with its evidence, never a defect.
- The sandbox's practice mode (`server/src/auth/sandbox.ts`): Sila's test bank («Тестовый банк Sila») in the bank list,
  a tester signed in at one company acting through another party's link (recorded «открыто … в песочнице»), Sila's admins
  opening any party's seat and reading file e-mails in the mail view, every e-mail held except to the testers
  (`SANDBOX_MAIL_TO`). «Начать сначала» (`/admin/reset`, sandbox build only): never pressed.
- Bulk and multimodal are chosen only by the file's opener (the importer, or the broker opening for its client).
- «Скачать товары» on the declaration sheet exports the goods (xlsx, csv); the format choice for the sheet's download
  (Excel in box order now, the FCS's XML when built, PDF) is the owner's answer to BC-02.
- A file's name is the tariff's short name of its goods, with a pencil to rename it (`nameFile`); the head of a file is
  one for every party (`file-header.tsx`).
- The operator of ГИС ЭПД: none connected yet («Нету ещё»). The eBL is off, shown greyed «Пока недоступно» with no reason
  on any client's screen (`EBL=off`; `catalog.ts` `Not available yet`); paper bills and sea waybills stand.
- A company's papers are checked by hand by Sila's reviewer (c14), the promise up to one working day (A1); the registers
  (ЕГРЮЛ, the FCS's register of customs representatives) are read by the server later.
- The request for a letter of credit waits for a proforma or contract signed by the supplier.
- Law sources: Russia's and the EAEU's only (c10); no foreign list or registry in screening or due diligence.
- The importer or broker marks only «Выпущено» and the day; the ДТ number is recorded when the filing is marked (c57).
- The law sits behind «?»: a step, a check or a requirement names its act on demand, not in the way (c36, c53, c71).
- A request link opens the party's session: no account is needed to act on it; acts that speak for the company
  (`policy.ts` `LINK_SPEAKS`) ask for the code Sila e-mails to the company, except for a sandbox tester (BS-08).
- No carrier or agent is added at `/admin/organisations` (c16): they come in by the link of the file that names them;
  `addOrg` adds banks only.
- One invoice per supplier (c64): another supplier's invoice is its own step («Инвойс другого поставщика»).
- The bank's own administrator manages the bank's people.
- The public distributed ledger is off (c28): the file shows «Записи не изменялись · проверено <дата>».
- The new-shipment preview lists only required documents; checks that nothing in law requires are not shown (c6).
- Bans are said, never held: only a body's ban stops a file («Под запретом», `catalog.ts` `STAGE.held`: "only that body
  lifts it"); a sanctions match is a flag for Sila's reviewer; every decision stays with the body that owns it, recorded
  with its reference.
- Filing into the FCS is out of scope; the broker may run a client's file alone, for a client on Sila or off it, on any
  payment (18 December; only an eBL is refused off Sila, `policy.ts` `opensOn`).
- A file has the person who answers for it: a colleague sees their own files, the administrator all (c106, BS-04).
- Sila's fee is built and off until Sila's administrator switches it on in «Финансы» (decision В-41).
- Partial shipments are parked; customs transit through Russia is built, the transit declaration's own form waits on
  its acts; the change of truck is marked on the way, not asked at set-up; box 54's contract is optional.
- The third audit's answers (`OWNER-ANSWERS.md`): the customs workspace stays as if the post is already there (BC-03);
  only the mark «таможня назначила досмотр» for inspection, no result (R3); shortage or damage stays with the trade's own
  documents' names (R4); after the buyer waives a credit's discrepancies the seller's task for the bank closes, Sila's
  checks stay (R5); net weight in box 38 not worked out with packaging (R6); foreign names as registered, no
  transliteration (R7, US-15); the file's title from the tariff stays (R8, US-14); a payment agent is not a fraud sign
  and gets no field of its own (TF-01).
- What can't run on the hosted sandbox because its clock can't move: a power of attorney running out, a collection's
  D/A maturity, a credit's expiry passing, reminders days away, the daily digest and the retention mail. Note what the
  screens say about those days; t8 runs them on the local stack.
- The real shipments' run (`docs/build/REAL-SHIPMENTS-RUN.md`, 2 January 2027): Sila opens files only for an import
  into Russia; goods delivered to a company in another member state, goods released there and bought as goods of the
  Union, and customs transit on to another member state (RL-04, parked) are not run and not gaps. The supplier's e-mail
  is optional at opening except under a letter of credit (c49): with none, Sila sends the supplier nothing and the
  opener adds its documents, marked «получен вне Sila, добавлен за отправителя». A household row on the mixed-use
  headings and a railway row on a line not named for the railway are a question on the goods step, not a requirement.
  The arrival posts are listed under two headings, border crossing points first. No delivery-country field on the
  consignment note.
- Known for launch and waiting on the owner (report only where the product claims otherwise): Russian hosting (BS-03),
  the sandbox off on the live service (BS-01), roles inside Sila's team (BS-05), the shared admin login (BS-02), ClamAV on
  the host (BS-10), qualified signatures and МЧД, the legal entity and the personal data operator's details (U6).

## Earlier findings: check they hold
The earlier Russian audits' registers:
- `docs/build/audit/2026-12-07/REGISTER.csv` (first audit, 114 cards A1 to A8, L1 to L6) and `QA-201.md` (201 cards;
  the open ones are listed in `docs/NEXT-STEPS.md` §3 item 9);
- `docs/build/audit/2026-12-14/REGISTER.csv` (second audit, 53 cards SR, FD, PS, RL; `status`, `fixed_in`), its
  `RECHECK.csv` and `repro/`;
- `docs/build/audit/2026-12-22/Sila-Russia-audit-vs-developers.pdf`;
- `docs/build/audit/2026-12-23/` (the 42 videos' comments c0 to c110 and the decisions: `Sila-screens-decisions.pdf`);
- `docs/build/audit/2026-12-29/` (third audit: `agents/*/REGISTER-*.csv`, 63 cards BC, BS, LM, TF, US; `VF/VERDICTS.csv`;
  `TRIAGE.md`; `OWNER-ANSWERS.md`). Its fixes are commits FX1 to FX6 (`git log --oneline --grep "audit 3"`).

Each workstream re-checks the fixed ones in its area: **holds** (one line: what you did and saw, quoted) or **reopens**
(a card with `Повтор: <id>`). Cards marked open or deferred («Отложено», «К запуску») stay open: confirm them only if you
meet them. The areas: t1 BS-07, BS-09, US-01, US-02, US-04, US-05, US-07, US-08, US-18, US-20, US-21, BC-06; t2 BS-04,
BS-11, BC-02, BC-10, US-12, US-13, US-16; t3 US-03, US-11, US-14, US-17, TF-01, TF-05; t4 TF-07, TF-08; t5 TF-02, TF-03,
TF-04, TF-06, TF-09, TF-10, BS-08, US-15, US-19; t6 LM-01, LM-03, LM-04, LM-06, LM-07, BC-01; t7 BC-03, BC-04, BC-05,
BC-07, BC-08, BC-09, BC-11, BC-12, LM-05; t8 BS-06, BS-10, BS-13. The first two audits' cards go to the workstream
whose area they touch.

**The real shipments' run** (`docs/build/REAL-SHIPMENTS-RUN.md`: three real document sets run by hand as the broker on
the local stand; commits `cc96582c`, `eb1524c2`, `14ab72ff`). Its fixes are re-checked, by hand on screen, on the copied
pack (rows 23, 24) and on every other row they reach:
- t2: the supplier's e-mail optional at opening, the opener adding the supplier's documents and their mark; a plate
  the same plate in Cyrillic and Latin letters, and a field holding the tractor's and the trailer's plate as two; the
  same truck's papers offered on every file on that truck, the broker's alone files included; the post the
  consignment note names read by the place check and the redirect, and a file after arrival brought only to that post;
  «свой документ» only on the actor's own row; no proforma asked of a file opened after the goods left, on open account
  or by collection; the household and railway questions on the goods step and each choice's own regulation named; the
  arrival posts under two headings for each mode.
- t6, by script over the whole tariff: no household row stands on a mixed-use heading unless the line's name says
  «бытов» or «домашн»; no railway row (ТР ТС 001/2011, 002/2011, 003/2011, ТР ЕАЭС 052/2021) stands unless the name
  says railway or metro. Then the same question for every other regulation whose list names ordinary goods' codes for a
  special use: which rows stand on code alone where the line's name doesn't say the use, with the count and the lines.
- t2, the run's reader misses (its "Reader misses": invoices' number, total, buyer, IBAN and Incoterm empty, the totals
  row read as a line, a line split in two; a packing list almost empty though its text layer holds it, a merged places
  cell; a consignment note's plates empty, its consignee in Latin letters read as another party) re-read on the copied
  pack: still missed is listed, not a card, unless a value is read wrong and marked sure.

## Where
**This run: local stands only (the owner, 2 January 2027).** Every step runs on the workstream's local stand, built from
`14ab72ff`, the commit the hosted sandbox runs. There are no real inboxes and no staff seat on the hosted sandbox: this
overrides every mention below of the hosted sandbox as the place a step runs, of inboxes, `SANDBOX_MAIL_TO`, the Gmail
budget and the owner's staff seat. Instead:
- **E-mail:** every address is the workstream's own on `.test` (`t3-importer@t3.az.test`, one per party). The stand keeps
  every e-mail it would send, with its text and its links (`TEST_ROUTES` keeps them): read it with `mail(to)` or
  `GET /api/test/mail?to=<address>` (`&all=1` for the last fifty), keep it in `mail/` as read, and act on its link as
  the party would, signed out. An account e-mail (confirmation, reset, invitation, signing code) is read the same way.
- **Sila's staff:** the stand's own staff seat (`STAFF_EMAIL` in the stand's `secrets.env`), used only on the
  workstream's companies.
- **The hosted sandbox** is read only and only by the lead: `GET /api/health` (the commit) and the crawl already in
  `CHANGED-WINDOWS.md`. No workstream signs in there, registers there or writes there.
- **At most four stands up at once** (memory): the workstreams run in waves (`BRIEF.md`).
The rest of this section describes both places; where it says the hosted sandbox, read the local stand.

- **The hosted sandbox:** https://sila-ru.onrender.com (Render, Frankfurt; the app, the reader, e-mail, PDFs and the
  evidence ledger in one service; its database on Neon), sign-in at https://sila-ru-signin.onrender.com (Keycloak).
  `GET /api/health` names the commit (`commit`) and the web build: `14ab72ff` on the day this prompt was last edited
  (2 January 2027); newer commits wait on the branch `claude/happy-euler-oet404`, and the owner decides when they go
  out. The audit judges the commit the sandbox runs: every `path:line` is at that commit
  (`git show <commit>:<path>`); a finding the branch head already fixes says so.
- **Its switches:** `SANDBOX=on`, `SCREENING=on` (Rosfinmonitoring's list, the UN Security Council's, ПП № 851's:
  `SanctionList` `rfm`, `un`, `pp851`), `CLAMAV=off` (PDFs with active content are still refused), `MAIL_TRANSPORT=gmail`,
  `NODE_ENV=production`, `EBL=off`, no chain anchoring (the admin shows «Записи не изменялись · проверено <дата>»), the
  fee off, `FX_RATES=on` (the Bank of Russia's daily rates), `REGULATION_WATCH=off`, `IDLE_AFTER_MINUTES=10` (the free plan
  sleeps: time a page from the second request, and note the first). What `/admin/health` («Состояние платформы») shows
  at the start is recorded in `BASELINE.md`.
- **The sandbox's mail.** In a sandbox an e-mail goes out only to the testers in `SANDBOX_MAIL_TO` (addresses, or
  @domains; `server/src/mail/outbox.ts` `heldBack`). Every other e-mail is kept and never sent. Sila's admins read the
  kept ones at `/admin/health`, card «Электронная почта», «Показать последние письма», «Поиск по адресу» (API:
  `GET /api/admin/mail/recent?to=<address>`, the last fifty): a file's e-mail with its text and its links replaced by
  `[link]`; an account's e-mail (confirmation, reset, invitation to a seat, signing code) never shows its text. So a real
  inbox receives mail only if its address or domain is in `SANDBOX_MAIL_TO`, which is the owner's setting: the audit never
  changes it. The lead sends the owner the audit's inbox addresses before the run. For an address not on it, check the
  e-mail in the mail view (subject, recipient, id, status, text) and take a party's link from the asker's file page
  («Скопировать ссылку», `components/sila/file-view.tsx`); the steps that need an account e-mail's link or code
  (confirming a registration, a password reset, a seat invitation, a link's code) go to the local stack.
- **The local stack** (the previous Russian audits ran there: `AUDIT-PROMPT-3.md` §9 and Appendix C;
  `docs/build/audit/2026-12-29/BRIEF.md` "Your stand"): PostgreSQL 16 on `127.0.0.1:5432`, Keycloak 26.8.0 in a container
  (realm `sila_test`; start it with `SILA_PUBLIC_URL=http://localhost:8080` for the database tests, BASELINE 29.12), the
  screens built in live mode, the server with `SANDBOX=on`, `TEST_ROUTES=true` (`TEST_ROUTES_SECRET`, header
  `x-sila-test`), `MAIL_TRANSPORT=log` (every e-mail with its links: `GET /api/test/mail?to=<address>`), chain anchoring
  off, the eBL off, built from `git archive <commit>` in the workstream's stand folder. It carries what the hosted
  sandbox can't: the clock, volume beyond the free plan, the fee switched on, production settings (`SANDBOX=off`),
  bans published and lifted, the link's code, load. Time: this code has no clock route; move time with a saved state
  whose dates lie in the past (`POST /api/test/reset` with `state`, `server/src/routes/test.ts`), with libfaketime where
  installed (it isn't on this machine), or for a rule's answer on a day by a script that sets the core's clock
  (`setEnv({ now })`, `web/src/lib/sila/env.ts`). Volume: `npm run scale -- prepare|measure`, `npm run load`
  (`server/scripts/scale.ts` refuses a database not named for tests).
- **Never:** Production or any deploy, a Render, Neon or GitHub Actions call, a setting changed, a database written
  outside the app's own screens and API; `/api/test/*` on the hosted sandbox; «Начать сначала»; publishing a ban or a
  rule, or switching the fee, at `/admin/rules` or `/admin/finances` on the hosted sandbox (they reach the owner's demos:
  read them there, act on them locally). The demo companies and their files (Горизонт Трейд, Дальпродукт, Югстрой
  Материалы, Автодеталь Импорт, ВЭД Партнер, Декларант Сервис, Юг-Брокер, Северный путь Логистик, Нева Шиппинг, Pearl
  Eurasia Line, АКБ «Северный капитал», the demo suppliers, and anything the audit didn't create) belong to the owner's
  demos: never changed, and a staff seat opens only the audit's own companies. The audit's companies carry the
  workstream's prefix and are listed at the end for the owner to keep or remove.
- **Sites that answer only from Russia** (customs.gov.ru's open data, egrul.nalog.ru, some FCS, EEC and ministry pages):
  there is no computer in Russia for this run. Try the official mirrors (publication.pravo.gov.ru for acts,
  docs.eaeunion.org for the Commission's), then Sila's library copy checked against its `sha256`, marked as a copy;
  what still can't be read goes under "Not covered, and why" with what it would have checked. Never fill it from memory.
- **Real browser:** Playwright (`require('playwright')`, `chromium.launch()`), one browser context per party, so each
  party is its own person; Russian first, English where a foreign party reads.

## Inboxes and the e-mail budget (not in this run: the stand's mail log, above)
- The lead's inbox helper (in the lead's scratch folder; the workstreams use it, never build their own): `new <name>`
  makes a real mailbox with a random suffix and prints its address, `addr <name>`, `list <name>`, `read <name> <id>`
  (the text, headers and every link), `wait <name> <subject-regex> [seconds]`. One inbox per party, named with the
  workstream's prefix (`t1-importer`, `t3-supplier`). Never a real company's address; never `.example` (Sila keeps those
  as addresses no mailbox can have, and sends them nothing).
- Sila sends news about a file in one e-mail per company every five minutes (`server/src/mail/burst.ts`), at most 30 an
  hour to one address (the 31st brings the hour's-end mail «heldHour»), 300 an hour per company. The Gmail sender carries
  about 500 a day for everyone: budget about 60 e-mails per workstream; where a step would send many, check a few and
  note the rest; no loops that resend. If mail stops for everyone, tell the lead and go on with the screens and the mail
  view.
- Each e-mail met is kept in the workstream's `mail/` as received (headers, text, links) with its mail-view id where it
  has one.

## Signing in
- New companies register at `/register` (`?kind=trading`, `?kind=broker`) with a real inbox on `SANDBOX_MAIL_TO`, as a
  real company would (the confirmation e-mail, the password at Keycloak, two-step sign-in where you choose it). Strong
  passwords of your own, kept in your folder, never in the register.
- Company numbers: an ИНН (10 digits for a company, 12 for an ИП), ОГРН (13) or ОГРНИП (15) and КПП (9) that pass the
  code's own checks (`web/src/lib/sila/parties.ts` `validInn`, `validOgrn`, `kppGiven`), made up, never a real
  company's, never another workstream's (the server refuses a second company with the same numbers: «Компания уже
  работает в Sila: попросите доступ у ее администратора»). The broker's number in the register of customs
  representatives is made up in the register's form and stated as made up in the card where it matters.
- Sila's side (verifying the audit's registrations, a bank's account, a customs officer): the staff seat the owner names
  for the run, used only on the audit's own companies. Never a shared login whose password or hash sits in the repository
  (BS-02).
- Off-Sila parties (supplier, forwarder, line, ship's agent, the client off Sila, a bank by its link, an inspection
  company) act from the link in their own inbox where it is on `SANDBOX_MAIL_TO`, signed out, as a real one would; else
  from the asker's «Скопировать ссылку», in a context signed in as the workstream's tester, which the sandbox records as
  the tester and doesn't ask the code of. Say which in every step.

## Documents
The packs in `scripts/packs/` (`README.md`; each shipment has «00 Что выбрать.pdf», documents numbered in sending order,
each planted defect beside its corrected copy; `kit.cjs` refuses a pack without them and dates everything from
`PACK_DAY`):
- `ru-01-05.cjs`: 01 office desks, Ningbo, sea to Saint Petersburg, FOB, open account, sea waybill (an invoice line's
  digits swapped); 02 Wi-Fi routers, Shenzhen, air, FCA, advance (the air waybill's gross weight); 03 towels, Denizli,
  road through Верхний Ларс, CPT, D/P (the CMR's packages); 04 black pepper, Vietnam, sea, CIF, D/A, paper bill through
  the banks (the EAV names another invoice); 05 LED lamps, China, rail through Забайкальск, DAP, letter of credit (the
  invoice over the credit; refused, corrected, presented again).
- `ru-06-10.cjs`: 06 frozen salmon, Chile, sea, FOB, the importer's forwarder named at opening, sea waybill, open account
  (the veterinary certificate's batch); 07 frozen raspberries, Serbia, road, CPT, D/P, the EAEU–Serbia agreement (a general
  certificate instead of СТ-2); 08 new cars, China, sea to Vladivostok, FOB, the importer booking the line, telex release,
  advance (the transfer short, the ОТТС's models); 09 medical devices, Germany, air, EXW, forwarder named after opening,
  open account (a six-digit code); 10 wine, Georgia, road, DAP, a credit financed by an import loan (shipped late; waived).
- `ru-11-16.cjs`: 11 hazelnuts, Türkiye, sea to Novorossiysk, CIF, credit, the line's eBL (insurance under 110 %); 12 raw
  cane sugar, Brazil, bulk on a chartered vessel, CFR, charter party bill, open account (the draft survey's weight); 13 LED
  panels, rail container to Moscow, FCA, D/A (an invoice number used again); 14 tyres, China, road through Кани-Курган,
  CIP, advance (an expired certificate under ТР ТС 018/2011); 15 black tea, Sri Lanka, air, FCA, open account, a
  developing country's preference (form A from the chamber); 16 bearings, Germany, sea, DDP (the invoice says DAP).
- `user-6-10.cjs` (no planted defect, each run to release): u6 bed linen, Turkey, road, D/P, Верхний Ларс then transit to
  the Львовский post; u7 LED lighting, sea to Saint Petersburg and rail under transit to Moscow on one multimodal bill, a
  letter of credit; u9 cosmetics, air, open account (ТР ТС 009/2011 picked); u10 rapid flu tests, air, advance (the
  medical device pick). u8 (goods released in another member state) is not run: Sila opens files only for an import into
  Russia.
- `demo-3.cjs` (the demo's parties; `PACK_SET=broker` for the broker's set): d1 LED panels, sea, CIF, open account, sea
  waybill, the agent's delivery order; d2 polyethylene made in the UAE, Jebel Ali, sea, CIF, letter of credit, paper bill
  (the anti-dumping duty on Uzbekistan's HDPE makes the origin certificate count); d3 LED bulbs, FOB, advance, the
  forwarder's house bill.
- `ru-17-18.cjs`, the real shipments' shapes with invented parties, written by the lead before the run (through
  `kit.cjs`, with its «00 Что выбрать.pdf» and each planted defect beside its corrected copy; nothing of the real sets in
  it: no name, number, figure or layout copied from them): 17 a groupage truck from Türkiye under a TIR carnet, four
  suppliers with one invoice each (c64), four files on the one truck, the broker alone for its clients, no supplier
  e-mail, every document uploaded by the broker; the tractor's plate in Latin letters on the CMR and in Cyrillic on the
  carnet, one field holding the tractor's and the trailer's plates; one CMR's box 13 naming another post than the one
  chosen at opening (planted, then corrected); one file's goods an industrial controller under 8537 and a pump under
  8413. 18 one truck, one invoice, the file opened after the goods left, open account, run to the declaration sheet.
  Their invoices, packing lists and CMRs are laid out as the trade prints them, with the features the real run's reader
  missed: a bilingual invoice with a totals row and a line running over two rows, a packing list with a merged places
  cell, the consignee on the CMR in Latin letters.

The packs print fixed buyers (ООО «Балтика Фудс Трейдинг» and ООО «Оазис Таможенный Брокер», or the demo's). Copy the
pack script into your own folder and change only its parties block to your own companies (names with your prefix, your
ИНН, ОГРН, КПП), or register under the printed cast in your prefix and log the consignee flags Sila rightly raises;
never change the repository's packs. Dates move with `PACK_DAY`; `PACK_RUN=2` moves a pack's document numbers for a
second run in one account.

## Before the run (the lead)
- `BASELINE.md`: the sandbox's commit and `/admin/health` at the start; the branch head; `node server/scripts/check-home.mjs`,
  `node server/scripts/check-screens.mjs`, `node server/scripts/check-facts.mjs` on the audited commit; the function count
  by script as the third audit's `FUNCTIONS.csv` was made (1,240 rows at `e1c14a69`: 279 commands by that count, 218 keys
  of `COMMANDS` today, 114 document types, 88 pages, 112 server routes, 43 checks, 7 customs signals), recounted at the
  audited commit.
- No inboxes and no hosted staff seat in this run (the owner, 2 January 2027): the stands' mail logs and staff seats.
- `ru-17-18.cjs` written and printed; a fresh pack set per workstream, with its own companies; the local stacks up (each workstream its own ports, database
  names and Keycloak container, as `2026-12-29/BRIEF.md` laid them out).
- `CHANGED-WINDOWS.md`: both web builds, `94660a28` and the audited commit, served in turn on the local stand after
  the crawl suite's world and pictured (`SNAP=<dir> node web/tests/e2e-live/screens-snap.cjs`, laptop and phone), then
  `python3 web/tests/e2e-live/screens-diff.py <approved> <audited>`: each page that differs, with its change. Beside it,
  the windows the commits since `94660a28` change that the crawl's world doesn't reach, named from their diffs
  (`git log 94660a28..<commit> -- web/src server/src`): as this prompt was edited, the new-shipment form's supplier step
  without an e-mail and its goods step's household and railway questions, each choice of a shared act by its own
  regulation, the arrival posts in two groups, a document added for its sender («получен вне Sila, добавлен за
  отправителя»), the same truck's papers offered on another file, the post named on the road document, the declaration
  waiting for the importer's ИНН (boxes 8 and 14), the proforma not asked once the goods shipped or the supplier's
  invoice is in. Each with the workstream and set-up row that meets it.
- After the run: the audit's companies on the sandbox listed (`COMPANIES.md`), for the owner to keep or remove.

## What to ask at every step (besides now against should be)
1. Does it work at all, and does the server allow what the screen offers and refuse what it doesn't? Try what the
   screen hides for this party through `POST /api/commands/<name>` as that party: the refusal's code and its words.
2. Does it lead with where things stand and the one thing to do now, for this party («Ждет вас» on «Поставки», the step
   list on the file)? Does finished work collapse to one line (who, when, the reference)?
3. Is the right party acting, in the right order, under the rule that governs the step (a credit's documents examined by
   the bank, UCP 600 art. 14 and 16; a collection's only presented, URC 522; the customs representative acting in the
   declarant's name, ТК ЕАЭС ст. 401 to 405)? Is every decision left with the body that owns it (customs in ЕАИС, the bank,
   the carrier for the delivery order, Россельхознадзор), recorded with that body's reference, never shown as Sila's or
   the user's?
4. Is the same thing named the same way everywhere: each document by the library's name (`catalog.ts` `DOC`, e.g.
   «Выписка из ЕГРЮЛ (ЕГРИП)», «Свидетельство о включении в реестр таможенных представителей», «Договор с таможенным
   представителем», «Морская накладная», «Железнодорожная накладная (ЦИМ / СМГС)»), the file, the parties, the steps, the
   e-mails and the PDFs?
5. Does it ask for, and show, what Russian law and practice need, as they are printed: ИНН with its check digits, ОГРН or
   ОГРНИП, КПП (9 characters; none for an ИП; set in the company's settings, `setCustomsCode`), the ЕГРЮЛ extract, the
   signatory's authority (the decision appointing the head, a power of attorney, a machine-readable one where signing
   electronically), the broker's entry in the FCS's register of customs representatives (ТК ЕАЭС ст. 402) and its contract
   with the client (ст. 405), roubles with kopecks (two decimals) and a foreign currency at the Bank of Russia's rate of
   the day, the contract's unique number (УНК) at 3 million roubles or more (Instruction 181-И; `engine.ts` `CHECK.unk`),
   ТН ВЭД ЕАЭС codes of 10 digits, the post by its 8-digit КТО code (`catalog.ts` `POSTS`: 42 posts, among them Большой
   порт Санкт-Петербург 10228020, Новороссийск, Владивосток, Восточный, Находка, Шереметьево, Внуково, Домодедово,
   Пулково, Толмачево, Астрахань, Оля, Махачкала, МАПП Верхний Ларс, Забайкальск, Пограничный, Кани-Курган, Краскино,
   Кяхта, Яраг-Казмаляр, Адлер (Псоу), Нижний Зарамаг, ЖДПП Забайкальск, Гродеково, Наушки, Дербент, the stations of
   Moscow, the Московская область inland posts from Львовский to Черноголовский, Минераловодский), and each body's own
   document by its name (ветеринарный сертификат, фитосанитарный сертификат, разрешение на ввоз Россельхознадзора,
   свидетельство о государственной регистрации, регистрационное удостоверение, сертификат и декларация о соответствии
   with their number in Росаккредитация's register, ОТТС or СБКТС)?
6. Are the names the trade's own (ТК ЕАЭС, the ДТ's графы by Решение № 257, ДТС-1 and ДТС-2, коносамент, морская
   накладная, CMR, СМГС, деливери-ордер, UCP 600, URC 522, Incoterms 2020), never coined? Does it promise anything the
   product doesn't do (filing, release, a bank's examination, a body's check), or name what is off (the eBL beyond
   «Пока недоступно», the bodies, the public ledger, the fee while off)? Does any screen, e-mail or PDF name another
   market's bodies, places, money or law, including what `check-home.mjs` doesn't catch (the library's English name of
   the terminal's gate pass, `DOC.GATE`, «Gate pass (KPA)», is one)?
7. Is the Russian Russian as practice writes it: no English left in it, no Latin letters inside Cyrillic words,
   agreement and the three count forms (1 место, 2 места, 5 мест), dates as ДД.ММ.ГГГГ, amounts as «1 234,56 ₽», times in
   Moscow time and, where a post's zone differs (`POSTS[].zone`: Asia/Vladivostok, Asia/Chita, Europe/Astrakhan and the
   rest), said so? Is the English beside it as clean for a foreign supplier? No words from another case (a credit's words
   on an open account, a reefer's on bearings)?
8. Is anything said twice, or shown that this party doesn't need? Is a status shown once per screen?
9. Wrong input: is it caught, in the screen's language, naming the field («Неверные контрольные цифры ИНН: укажите его,
   как в свидетельстве о постановке на учет», «Неверная контрольная цифра ОГРН…»; a КПП for an ИП; a document dated ahead
   of today; an amount with three decimals; a 6-digit code)?
10. A long Russian company name («Общество с ограниченной ответственностью …») in every place that shortens one: is
    the text read from the page whole, or cut where it matters (a party named wrongly)?
11. Holds: where Sila stops a party (opening, sending, approval, filing, release, a bank's act), which law makes it a
    hold? Only a full prohibition blocks (Решение № 30's bans, the food embargo of Указ № 560 and ПП № 778 as the library
    holds them); everything else flags, and everyone concerned is told at once. A hold no law justifies, or a flag where
    the law does hold, is a finding. A refusal in `actions.ts` (`need(…, "<code>", …)`) is quoted with its code.
12. Printed and downloaded: the declaration sheet (its PDF; «Скачать товары» as xlsx and csv), «Скачать документы» (each
    document as its original), the bank set's PDF (`/api/bank-sets/:id/pdf`), Sila's invoice (`/api/billing/invoices/:id/pdf`,
    счёт на оплату with the amount in words), customs' brief (`/api/briefs/:id/pdf`), a document's print, the audit log's
    CSV. Field by field against the documents and the screen: the same values, A4, Cyrillic whole, fonts embedded, a CSV
    that opens in Russian Excel in columns.
13. What the flow leaves behind: once filed and released, what Sila holds is the confirmed data, never a value read with
    low confidence and not confirmed by its sender.
14. The browser's console: no error beyond the expected 401 on `/api/auth/me` signed out; keyboard focus visible; touch
    targets about 44 px on a phone.
15. Every e-mail the step sends (`web/src/lib/sila/mail.ts`: 42 kinds; `server/src/mail/templates.ts`: 15 account
    e-mails; who is told what, `docs/build/MESSAGES.md`): it arrives once, to the right party only; sender and subject
    right; the reader's language first, then the other; its link opens the right page in the right state (phone too), and
    says so plainly once used or ended; what it says matches the screen; reminders only when due.
16. Access inside the company (c106): the file's handler and the company's administrator see it; a colleague who doesn't
    handle it doesn't, by list, by number, by document, by message, by API (`GET /api/state`).
17. Money and days: every amount worked by hand from the line, the rate, the value and the day, to the kopeck, and labelled
    for what it is (an estimate, a declared figure, a paid one); every term counted on the production calendar
    (`web/src/lib/sila/home.ts` `CALENDAR` for 2026 and 2027, a last day on a day off carried to the next working day by
    ТК ЕАЭС ст. 4 п. 6), in Moscow time.
18. Personal data: what the step collects or shows about a person, whether the job needs it, and whether the consent
    (`/consent`, its version on the registration record) covers it (152-ФЗ ст. 9).

## The finding: traceable on its own
Every finding is a card in Russian with every field filled, most severe first. A finding without its quotes, its route
and its file reference doesn't reach the report. The card is the third audit's (`AUDIT-PROMPT-3.md` §10) with the quotes
the owner asked for ("traceable to quote etc like in our other audits") and the step's now and should-be:

| Поле | Что в нём |
|---|---|
| **ID** | `<ws>-NN` (`t3-07`); the verifier's verdict is added, never a new ID |
| **Вид** | ошибка (Sila doesn't do what it says), закон, практика, нет (a gap), мешает, риск, системы, заявление, консолидация |
| **Тяжесть** | критично, высокая, средняя, низкая (below) |
| **Повтор** | the earlier card or decision it concerns (`Повтор: BS-04`), or «новое» |
| **Раздел** | the stage (A to I) and the report's area |
| **Сторона** | the party and its seat (the importer's administrator, a clerk, the supplier by its link) |
| **Досье и шаг** | the file's number as Sila shows it, the set-up row, the step |
| **Окно** | the route (`/broker/declaration/?id=…`), the width, the language |
| **Заголовок** | one plain line: what goes wrong, for whom |
| **Сейчас** | what Sila does, with the exact values that show it |
| **Цитата с экрана / из письма** | the exact words Sila shows or sends, verbatim in «…», with the window's route, the party, the file and the step; for an e-mail its subject, recipient, the inbox's message id or the mail view's id (`#1234`), the time |
| **Ключ сообщения** | the catalogue key that produced the sentence (`grep -rn "<the words>" web/src/lib/sila/msg-catalogue.ts web/src/lib/sila/*-ui.ts`): `lead.planOf.9`, `SHELL_NAV_UI.shipments`; for a refusal its code and `actions.ts:<line>` (`not_verified`); for a sign-in page the theme's key; «нет ключа» is itself a finding |
| **Как должно быть** | the behaviour a practitioner would accept, so a developer can build it and a tester check it |
| **Цитата нормы** | the expected walk it departs from (`PRACTICE.md` §9 row, or the §2–§8 point); the article quoted verbatim; the act, its article, part and point; the edition in force on the step's day; the official source's URL; the day read; official copy or not (Sila's library id where it holds it). Practice sources named and dated. The owner's decision quoted where it is the basis |
| **Почему это важно** | the consequence for the company in time, money, liability or risk, only as far as the norm says |
| **Правило в коде** | the one function whose answer is wrong (`path:line` at the audited commit), and every place that reads it (`grep`) |
| **Корень** | why the rule gives that answer: wrong data (a list, a rate, a code, with its source), a wrong rule (the condition or the formula), a missing rule, a wrong model (the flow itself isn't practice's), or words on a screen not read from the rule; and which of the checks in `scripts/check.sh` let it through |
| **Исправление** | the change at that rule; or, where the model is wrong, the model it should become |
| **Защита** | what keeps it from coming back: the guard that holds the rule over every case of its kind (a check in `scripts/check.sh`, a fact's one test of its outcomes), never a test of this one example (`CLAUDE.md`) |
| **Воспроизведение** | steps from a clean state on the hosted sandbox or the local stack, or a script in `repro/` anyone can rerun |
| **Уверенность** | проверено, средняя, под вопросом, and why |

| Тяжесть | Значит |
|---|---|
| критично | a company may lose goods, be fined, be refused release, pay wrongly, breach sanctions or the law, or lose data; another company's data reachable; Sila shown deciding what a body or a bank decides |
| высокая | money wrong, a document asked of the wrong party, too late or not at all, a step practice can't follow, a wrong party told, data retyped into a system the party must use |
| средняя | extra work, a step out of practice's order, a confusing name, an error in part of the cases, a wrong citation |
| низкая | wording, small things |

**A pass** is one line, and it too names what was seen: `<ws>-P-NN · route · file · step · «the quoted line» · what it
was checked against (the norm or the decision)`.

**The step log.** Every step of every row is one line of `STEPS-<ws>.csv`:
`row,file,step,party,route,now_quote,msg_key,should_be,basis,result,shot`, where `result` is `pass` or the card's ID. It
is what makes the audit traceable step by step, pass or fail.

## Stages
**A. Before signing in** (only the way in): `/login` and Keycloak's pages at sila-ru-signin (password rules, a locked
account, the recovery codes and authenticator pages, language), `/register` with and without `?kind=`, `/verify-email`,
`/forgot-password` (a known, an unknown and a malformed address: the same answer on screen), `/reset-password` and its
link used twice, `/accept`, `/join`, and what a user accepts: `/terms`, `/privacy`, `/consent`. The language menu
(Русский, English) on each. `/verify` answers as a page that isn't there, and nothing links to it (BC-06).

**B. New companies joining.** Two kinds register themselves: a trading company (importer, «Торговая компания») and a
customs representative («Таможенный представитель»). Every other way in:
- an importer from a cold start (`/register?kind=trading`) and a customs representative (`?kind=broker`);
- an importer invited by its broker (the e-mail `invite_client`, and the broker's shareable invitation link), a brokerage
  invited by an importer appointing it on a file (the file waits for it, `awaitingBroker`; the e-mail `invite_broker`);
- a supplier, forwarder, line or ship's agent from its request link, asking for an account there (`claimAccount`, the
  e-mail «Ваша учетная запись Sila для …», then `/accept`); a foreign supplier gives its checklist on its link
  (`giveKyb`);
- a bank: never self-registered, opened by Sila's team at `/admin/organisations`, its people managed by its own
  administrator;
- customs officers from a head's `/join` link or «Добавить сотрудника таможни» at `/admin/desks` (c22); colleagues at
  `/accept`; one person in two companies (`/workspaces`).
Good input, then bad: ИНН with a wrong check digit, ОГРН of 12 digits, an ИП with ОГРНИП and a 12-digit ИНН, the broker's
register number missing, an address already registered (the same answer on screen; its owner gets «Кто-то пытался
зарегистрироваться с вашим адресом»), a second registration of the same ИНН or ОГРН («Компания уже работает в Sila…»,
and its administrators hear of it, `registeredAgain`), an unconfirmed registration taken over by a second one (US-01),
the company's e-mail different from the person's, passwords that differ or are under 12 characters, a missing field, a
name with «» and an apostrophe, a branch's КПП. The confirmation e-mail arrives and its link works once (and says so on a
second use); signing in before confirming says what to do; the password isn't asked twice after confirming (US-20).
Then the company's papers at `/trade/papers` or `/broker/papers` («Документы компании»), by the library's names
(`parties.ts` `partyPapers`): an importer «Выписка из ЕГРЮЛ (ЕГРИП)» and «Документ о полномочиях подписанта»; a customs
representative those and «Свидетельство о включении в реестр таможенных представителей»; a ship's agent also «Назначение
агента перевозчиком»; a line also «Условия перевозки»; a bank «Банковская лицензия» and «Полномочия на подписание»; a
foreign company «Выписка из торгового реестра (иностранная)». Uploaded, read, corrected; Sila's reviewer decides at
`/admin/verifications` («Проверка компаний»), with a reason when refused (US-05) and the e-mail `verification`; the
promise up to one working day (A1). A power of attorney runs to its date (`PAPER_RUNS_TO`): its reminder waits for t8's
clock. Before verification only the commands in `BEFORE_VERIFIED` (`actions.ts`) work: try to open a file, appoint a
broker, accept an appointment, ask for an invoice to top up, and see each refused with «Sila проверяет вашу компанию:
работать с поставками можно будет после проверки». What does the first sign-in show each kind of company?

**C. The company and its people.** «Компания и команда» (`/trade/settings`, `/broker/team`): invite a colleague (the
e-mail «… приглашает вас в … на Sila»), the administrator and the members, who approves the declaration for the broker,
the file's handler and «назначить» (`assignFile`, c106), access (`setAccess`), a second seat, a person only invited not
offered as a contact, the last administrator leaving; the ИНН and КПП changed only by the administrator and sent back to
Sila's reviewer (`setCustomsCode`). The account page `/account`: «Почта для входа и писем Sila» changed and reverted, the
language, the password, two-step sign-in and «Вход по отпечатку или лицу», ending other sessions, API keys, downloading one's own data
(«Скачать»), the daily digest, deleting the account and closing the company, and what the other parties then see.

**D. The broker and its clients.** `/broker/clients`: «Добавить клиента» (name, e-mail, «Пригласить в Sila»; no ИНН asked
there, c30), a client recorded off Sila, the client's page (`/broker/clients/?id=`), the contract with the client shown
only once written (c37, c38); the appointment by an importer on Sila («Договор с таможенным представителем», signed once
per broker), accepted and declined, ended mid-file (`endMandate`) and a new broker appointed; the consent to share files
with customs given by the importer in its appointment (c82). The broker's desk: «Поставки» with «Ждёт вас», «Запросы»,
«Сообщения», «Вопросы таможни», «Компания и команда», «Документы компании», «Библиотека»; a file opened for a client
(`/broker/new/?client=`), the file (`/broker/file/?id=`), the declaration sheet (`/broker/declaration/?id=`), «Скачать
товары», «Скачать документы», the bank set (`/broker/bank-set`).

**E. Money.** On the hosted sandbox the fee is off: the wizard shows no fee, nothing is charged, and «Баланс и счета»
(`/trade/balance`) shows as `canSeeBalance` says; record what each party sees. On the local stack, with the fee switched
on in «Финансы» (`/admin/finances`, once Sila's details pass `sellerGaps`): the bands (`payments.ts` `FEE_BANDS`:
1,000 ₽ up to 200,000 ₽ of value, then 1,500, 2,500, 4,000, 6,000, 8,000, 10,000 and 15,000 ₽, a band's edge in the lower
one) at each edge, the value in a foreign currency at the Bank of Russia's rate of the day, a currency with no rate, the
fee changed between the form and the opening («fee_changed»), a balance that doesn't cover it (the draft kept), the
invoice to top up (at least 1,000 ₽, `MIN_TOP_UP`) and its PDF with VAT under each of Sila's tax systems (`VAT_REGIMES`),
the top-up and the refund recorded by «Финансы», the journal and its CSV; a file cancelled or deleted (nothing returned,
decision В-41, and is that said where it matters); a broker opening a file for its client (the opener is charged,
`actions.ts` `createShipment` `payer = a.org`, while only an importer's administrator tops up, `policy.ts` `canTopUp`:
what the broker is told); a member against the administrator. Beside Sila's fee, the duties and taxes on the sheet: the
ЕТТ rate, VAT 22 % or 10 % (ПП № 908, 688), the customs fee by the value's band (ПП № 1637: 1,231 ₽ to 73,860 ₽; the top
fee for radio-electronics), excise at 363-ФЗ's rates for 2027, the recycling fee said, not estimated; each labelled as an
estimate until the day customs registers the ДТ (ТК ЕАЭС ст. 38 п. 8).

**F. Shipment files, each to release.** Open each set-up below. In each, every party's window at every step: the
new-shipment form (`/trade/new`, its steps «Поставщик», «Товары», «Сделка», «Транспорт», «Таможенный представитель»; the
preview of required documents), the documents asked of whom and by when (`catalog.ts` `MILESTONE`), uploads and the
reader, corrections and documents sent back, «Проверки», the bank's steps under the payment, the declaration sheet
(values, the method of valuation and ДТС-1 or ДТС-2, duty, taxes, fees), «утверждена к подаче» (BC-04), the filing
recorded with the ДТ number, «Выпущено» and its day, the delivery order and the gate pass, the file's history, the
documents downloaded, and every e-mail each party gets against `docs/build/MESSAGES.md`.

**G. Several people at once.** Importer and broker on one file at the same time; two seats of one company; the handler
and a colleague (c106); the administrator reassigning a file; a command sent twice.

**H. Access.** Can a party reach another company's file, document, bank set, invoice or desk by its address
(`/trade/shipment/?id=`, `/broker/file/?id=`, `/customs/pack/?id=`, `/api/blobs/:sha`, `/api/bank-sets/:id/pdf`,
`/api/billing/invoices/:id/pdf`) or through the API (`GET /api/state`, `POST /api/commands/<name>`)? Does the server
refuse each action the screen doesn't offer that party (`COMMAND_DESKS`, «Ваша компания не может выполнить этот шаг»)? A
broker whose appointment ended; a customs officer at another post; a link used twice, expired or forwarded: the sandbox
lets a tester act through any link, so the "link used by someone else" check and the link's code (`LINK_SPEAKS`, 428
`link_code_needed`) run on the local stack with `SANDBOX=off`.

**I. Around the product.** Messages («Сообщения»), notices and their e-mails, the daily digest; the importer's partners
(`/trade/partners`), «Направленные и полученные» (`/trade/documents`), the library (`/trade/library`, importers only;
`/broker/library`, `/customs/library`); the link pages (`/request/?t=`, `/request/bl/?t=`, `/request/bank-set/?t=`) and
the pages behind them (`/trade/bl/?id=`, `/trade/bank-set/?id=`); customs' windows: «Поставки» (`/customs`,
`/customs/arrivals`, the file at `/customs/pack/?id=`), «Вопросы» (`/customs/questions`), «Библиотека», «Аналитическая
справка» (`/customs/brief`, heads only, and its PDF), «Должностные лица и доступ» (`/customs/officers`), the notices;
customs has no look-up by number (c109: removed, must stay gone); the bodies' routes (`/agency`, `/agency/file`,
`/agency/lookup`, `/agency/measures`, `/agency/questions`, `/agency/settings`) reached by no file and named by no trade,
broker or customs screen beyond the documents the law asks of the trader; Sila's admin: «Обзор» (`/admin`), «Проверка
компаний» (`/admin/verifications`, `/admin/monitoring`), «Организации» (`/admin/organisations`, `/admin/desks`),
«Предложения», «Состояние платформы» (`/admin/health`: the mail card, the ledger card), «Требования к документам»
(`/admin/rules`: read only on the hosted sandbox), «Автозаполнение» (`/admin/reviews`), «Финансы», «Журнал аудита»
(`/admin/audit` and its CSV); «Помощь» is off (`helpOn`).

## The set-up table: files to release
Built from the opening choices the code walks (`server/test/journeys.test.ts` `DIMS`: payment `lc`, `dp`, `da`, `open`,
`advance`, `ncv`; the eleven Incoterms rules; carriage `sea-paper`, `sea-swb`, `sea-ebl`, `air`, `land`, `rail`; who books
`forwarder`, `line`, `self`, `later`; the broker `api`, `signed`, `invited`, `later`, `alone`, `in-file`, `known-in-file`,
`waits`, `forwarder-names`, `line-names`, `supplier-names`; release `auto` or `hand`; sharing with customs `yes` or `no`;
the bank `account` or `link`; the credit `plain`, `terms`, `eucp`; and the turns in `pace`) and the form's own choices
(`web/src/lib/sila/wizard-page.ts` `WizardForm`: `bill`, `collection`, `telex`, `credit`, `bulk`, `multimodal`, `parts`,
`leaves`, `financing`, `products`, `others`, the clearance left to another party `arr:forwarder|line|supplier`, `auto`).

| # | Goods and pack | Route, post, term | Payment | Transport document | Who opens, and the turn |
|---|---|---|---|---|---|
| 1 | ru-01 office desks | Sea, Ningbo to Большой порт Санкт-Петербург, FOB | Open account | Sea waybill | A new importer of its own, its first file; the invoice line corrected |
| 2 | ru-02 Wi-Fi routers | Air, Shenzhen to Шереметьево, FCA | Advance | Air waybill | The broker for its client on Sila (`broker: in-file`); Роскомнадзор's and conformity documents |
| 3 | ru-03 towels | Road, Denizli through Верхний Ларс, CPT | D/P, the importer's bank by its link | CMR | The importer, broker appointed (`signed`); the CMR's packages corrected |
| 4 | ru-04 black pepper | Sea, Vietnam to Saint Petersburg, CIF | D/A, then unpaid: held, returned, protested (`unpaid-*`) | Paper bill through the banks | The importer; the EAV and the EAEU–Vietnam preference |
| 5 | ru-05 LED lamps | Rail through ЖДПП Забайкальск, DAP | Letter of credit; refused, corrected, presented again | СМГС | The importer with its broker; the gauge change (TF-04) |
| 6 | ru-06 frozen salmon | Sea to Saint Petersburg, FOB, the importer's forwarder | Open account | Sea waybill | The importer; the veterinary certificate (Россельхознадзор's lists), `books: forwarder` |
| 7 | ru-07 frozen raspberries | Road through Верхний Ларс, CPT | D/P | CMR | The broker for its client; the EAEU–Serbia agreement and СТ-2; phytosanitary certificate |
| 8 | ru-08 new cars | Sea to Владивосток, FOB, the importer books the line | Advance, the transfer short of the proforma | Bill released by telex | The importer (`books: self`); ОТТС, the recycling fee said |
| 9 | ru-09 medical devices | Air to Шереметьево, EXW | Open account | Air waybill | The broker alone for a client off Sila (`alone`); regcert; a six-digit code refused |
| 10 | ru-10 wine | Road through Верхний Ларс, DAP | Letter of credit financed by an import loan (`trust-receipt`); shipped late, waived | CMR | The importer; excise, marking, the minimum duty per litre (LM-04) |
| 11 | ru-11 hazelnuts | Sea to Новороссийск, CIF | Letter of credit with an amendment asked, declined, then accepted (`amended`) | eBL chosen: greyed «Пока недоступно», then a paper bill | The importer; insurance at 110 % (the CIF family) |
| 12 | ru-12 raw cane sugar | Sea, bulk on a chartered vessel, to Новороссийск, CFR | Open account | Charter party bill | The importer choosing bulk (the opener only); the weight certificate |
| 13 | ru-13 LED panels | Rail container to the stations of Moscow, FCA, under customs transit | D/A | СМГС | The importer; the invoice number used again; transit (M-TRANSIT) |
| 14 | ru-14 tyres | Road through Кани-Курган, CIP | Advance, insured | CMR | The broker for its client; an expired certificate under ТР ТС 018/2011 |
| 15 | ru-15 black tea | Air, FCA, the importer's forwarder | Open account | House air waybill | The importer; the developing country's preference, form A |
| 16 | ru-16 bearings | Sea to Saint Petersburg, DDP | Open account | Bill of lading | The importer; the invoice states DAP (the D family) |
| 17 | u6 bed linen | Road, Верхний Ларс, then transit to the Львовский post | D/P | CMR, the transit declaration | The importer; the vehicle's documents at an inland post; «Перецепка в пути» marked on the way |
| 18 | u7 LED lighting | Sea to Saint Petersburg, rail under transit to Moscow | Letter of credit | Multimodal bill (the opener's choice) | The importer; a second shipment drawn on the same credit (`drawn-under-credit`) |
| 20 | u9, u10 cosmetics, rapid tests | Air to Шереметьево | Open account; advance | Air waybill | The importer picking the products (`products`: ТР ТС 009/2011, the medical device); `ncv` samples on u9 |
| 21 | d2 polyethylene | Sea, Jebel Ali to Saint Petersburg, CIF | Letter of credit | Paper bill | The broker alone for a client off Sila on a credit (allowed: `opensOn` refuses only an eBL); the anti-dumping duty and the origin certificate |
| 22 | any pack | Any | Any | Any | Changes mid-file: opened after the goods shipped or arrived; «Отменить поставку» (US-17); deleted at opening; the supplier declines the order; two suppliers (open, advance, ncv only); clearance left to the forwarder, the line or the supplier (DDP); one item in parts in several consignments (`parts`); a duty basis (re-import, repair, VAT exemption for process equipment, charter capital, defence, diplomatic, charity); no broker until later (`broker-after-docs`, `broker-at-arrival`); a brokerage new to Sila invited and waiting, declining; the appointment ended once the declaration is prepared and another broker appointed; sending by hand against automatically; sharing with customs on and off; the mode, origin, terms or codes corrected; the supplier's invoice with another code or origin; FAS on a sea pack and DPU on a road pack by changing the select sheet's term |
| 23 | ru-17 groupage truck (the real shipments' shape) | Road from Türkiye under a TIR carnet to an inland post, CPT | Open account | CMR, TIR carnet | The broker alone for four clients, four files on one truck, no supplier e-mail, the broker uploading every document; plates as typed; the CMR's post corrected; the household and railway questions on the controller and the pump |
| 24 | ru-18 one truck (the real shipments' shape) | Road from Türkiye, FCA | Open account | CMR | The broker for a client, the file opened after the goods left; **timed**: from opening to the declaration sheet with every document in hand, minutes and clicks, and what took the time (each unsure field the broker confirmed, each wait) |

Across rows 1 to 24 every Incoterms 2020 family appears: the buyer carrying (EXW 9, FCA 2, 13, 15, 24, FAS 22, FOB 1, 6,
8), the seller carrying (CFR 12, CPT 3, 7, 23), the seller insuring (CIF 4, 11, 16 as DDP's invoice aside; CIP 14: the insurance
document asked only here), delivered (DAP 5, 10, DPU 22, DDP 16). For each: who books the carriage, who insures, what the
importer is asked for, and what customs adds to the value (ТК ЕАЭС ст. 40 п. 1 пп. 4, the freight to the Union's border).

## This run: five agents (the owner, 2 January 2027)
The nine workstreams below are run by five agents, and the lead verifies (it does the verifier's work itself). Each agent
reads the sections of the workstreams it carries, the rules above and the finding card; its cards are `a<N>-NN`.

| Agent | Carries | Set-up rows | Stand (BRIEF) |
|---|---|---|---|
| **a1, people and access** | t1 whole; t2's brokers and clients (not money); t8 items 4 (every message) and 5 (the clock) | 1 (its opening), 2, 9 (the openings only) | t1 |
| **a2, shipments by sea, air and rail** | t3 and t5 for its rows; t7 items on what customs sees | 1, 2, 4, 5, 6, 8, 9, 11, 12, 13, 15, 16, 18, 20, 21 | t3 |
| **a3, shipments by road, and changes mid-file** | t3 and t5 for its rows; t9 whole | 3, 7, 10, 14, 17, 22, 23, 24 | t2 |
| **a4, money and banks** | t4 whole; t2's money (stage E) | every row's payment; 5, 10, 11, 18, 21 in full | t4 |
| **a5, law, tariff and values** | t6 whole; t7's values, worked examples and the ДТ sheet's sums; t8 items 1 to 3, 6 and 7 (volume, production settings) | the values of every row | t7 (scripts first; the stand only for volume) |

Efficiency, in this run:
- Drive steps by the API and the driver's `text(who)`; open a browser window only where a screen is judged (a window in
  `CHANGED-WINDOWS.md`, or one a card quotes).
- A window the crawl found unchanged since the approved build is judged by its words, not its picture.
- An earlier card is re-checked only where `git diff e1c14a69 14ab72ff -- <its files>` touches its rule; otherwise it is
  listed as holding, unchecked, with the diff's answer.
- A class is swept by script (every tariff line, list row, rule), never one case at a time by hand.
- Read only your own workstreams' sections, the rules and the card; the rest on need.

## Nine workstreams and the verifier
One agent each, with its own companies (named with its prefix: «ООО «Т3 …»»), inboxes, browsers and local stack. At most
**four stands up at once** (memory; `BRIEF.md` "The waves"). Each writes at the top of its findings
what it covered and what it didn't, with why.

- **t1, joining, the company and its people (stages A, B, C).** An importer and a customs representative from cold,
  good and bad input; every other way in (invited by a broker, invited on a file, a supplier, forwarder, line and agent
  claiming from their links, a customs officer by `/join`, a bank opened by Sila's team); the papers, Sila's check and its
  e-mail; colleagues, roles, the handler; the account page; leaving; `/workspaces`; the consent and what 152-ФЗ asks of it.
  Inboxes: t1-importer, t1-broker, t1-colleague, t1-supplier, t1-officer.
- **t2, brokers, clients and money (stages D, E, G).** A brokerage's clients (added, invited, recorded off Sila, appointed
  by an importer on Sila, declined, ended mid-file), its desk and its lists; every money case of stage E (the fee off on
  the hosted sandbox, on at the local stack); two seats at once; c106 on every path. Rows 2, 7, 14, 23, 24: the real
  shipments' shapes, their re-checks and the reader's misses re-read ("Earlier findings").
- **t3, importer files outside the banks (rows 1, 6, 8, 12, 15, 16, 20, 22).** Open account and advance, sea waybill,
  telex release, the importer's forwarder, bulk, DDP, no commercial value, two suppliers, a file opened late, cancelled,
  deleted, clearance left to another party, products picked, the reader on each pack's documents as the sender would
  correct them.
- **t4, the banks (rows 3, 4, 5, 10, 11, 18).** Collections paid, unpaid, held, returned, protested; credits issued,
  presented, refused, waived, amended, drawn twice, financed; «Тестовый банк Sila» by its link and a bank with its own
  account and administrator; the bank set's PDF; who examines and who only presents (UCP 600 art. 14 and 16, URC 522);
  the eBL off and the paper bill in its place; a shipping guarantee or letter of indemnity before the originals.
- **t5, other modes, transit, broker-run files and access (rows 9, 13, 17, 21; stages H, I).** Rail with the gauge
  change, road with transit to an inland post, multimodal, the broker alone for a client off Sila on a credit; access between companies and inside one, by address and API; the link pages, in
  Russian as a Russian declarant and importer read them, and in English as a foreign supplier reads its link page.

Across t2, t3, t4 and t5 every mode is met: sea (paper bill, sea waybill, telex, charter party), air, road, rail,
multimodal, customs transit.

**t6, the legal database and the tariff (reading data and code against sources; no writes on the hosted sandbox, no
e-mail).** Scripts in your own folder, never in the repository. Grade every row: Текст (the official text), Копия (an
unofficial copy), Практика, Не найдено. First the sweeps the real shipments' run asks for ("Earlier findings"), then:
1. **The tariff** (`web/public/data/ru-tariff.json`: 13,294 lines of 10 digits, built from the Commission's chapters as
   of 01.11.2026, notes to 23.11.2026). (a) By script, every line: ten digits, a unit, a duty (ad valorem, specific,
   combined), each body's mark one of the 16 the file names (`agencies`) and mapped to its body in `law-ru.ts`, each mark
   from the list that sets it (Решения КТС № 317, 318, 299; Решение Коллегии № 30 sections; ПП № 778; `lists`); the
   conformity rows (`conformityRows`, `conformityOf`); the preferences (`pref`, Решение Совета № 8 of 2017) and the free
   trade agreements (`fta`: Vietnam, Serbia, Iran and the rest). (b) Every line against the ЕТТ as the Commission
   publishes it (eec.eaeunion.org, the chapters in force on the run's day): lines in one and not the other, the duty, the
   unit, the description; the turn of the year (what changed on 1 January 2027). (c) The national rates on goods of
   unfriendly states (`regulation/national-rates.ts`, 353 rows) and the anti-dumping, countervailing and special
   measures (`regulation/antidumping.ts`, 30 measures: goods, codes, origins, each producer's rate, the rate for others,
   the start and end days) against the Government's decrees and the Commission's decisions in force.
2. **The library** (271 texts, all marked official, and 348 amendments): fetch each `source.url`, compare with
   `source.sha256`; any change or amendment since `source.read`; for each text a hold or required document rests on, say
   whether the copy is the edition in force. Every act the registry cites (`law-ru.ts` `RU_INSTRUMENTS`, `law.ts`) has its
   text; list what practice needs and the library lacks as gaps.
3. **Requirements and checks.** Every requirement in `regulation/requirements.ts` (64, by body: the FCS 16, Росаккредитация
   10, Россельхознадзор 9 and the rest): its trigger, document, who gives it, when, what follows when unmet, against the
   article it cites. Every checklist rule in `catalog.ts` `RULES` (77: `G-*`, `P-*`, `M-*`, `O-*`, `U-*`, `B-*`, `T-*`) and
   every test group in `regulation/tests.ts` (11). From `docs/build/REQUIREMENTS-TABLE.md`, three lines each rule fires on
   and two neighbouring codes it doesn't, judged against the law's scope words.
4. **Holds.** Every refusal in `actions.ts` that stops a party and every `held` stage: the law that makes it a hold, or
   none.
5. **Sanctions and due diligence.** The three lists Sila screens (`server/src/screening/lists.ts`) against their bodies'
   publications; what a match shows and to whom (a flag for Sila's reviewer); no foreign source left (c10).
6. **Calendars, places, money.** The production calendar (`home.ts` `CALENDAR` 2026 and 2027) against ПП № 1466 of 2025
   and ПП № 1187 of 2026; the 42 posts against the classifier of customs bodies (`scripts/customs/kto.py`) and their
   UN/LOCODEs; the customs fee's scale (ПП № 1637 as amended by ПП № 1638), VAT rates, excise for 2027 (363-ФЗ), the
   Bank of Russia's rates as the server stores them.
Hand back `t6.md` and `t6/*.csv` (one per item, a row per unit, its grade and source).

**t7, what customs sees for given goods, the values and the ДТ sheet (the hosted sandbox for customs; scripts and the
local stack for the rest).** One importer and one broker of your own on the hosted sandbox, every sample file shared
with customs, and a customs officer of your own at the file's post (added at `/admin/desks` by the staff seat or by a
head's `/join` link).
1. **The sample.** For each of the 11 test groups one tariff line inside it; one line per body that has requirements
   and no desk (Росаккредитация, Минпромторг, Роскомнадзор, Росздравнадзор, ФСРАР, the Assay Chamber, Гохран, ФСБ,
   Росгвардия, Росприроднадзор, the labelling operator); goods under a ban, under an anti-dumping duty, under a national
   rate; about 30 lines, a few per file.
2. **The expected table,** by script from `regulation/` and `conformity.ts`: for each line the documents the trader is
   asked, by whom and when, the body, the checks, and the line each party reads. t6 judges the law in it; you prove the
   screens show it.
3. **The screens.** Customs at the post (`/customs`, `/customs/arrivals`, `/customs/pack/?id=`, `/customs/questions`):
   what the officer sees before arrival, the checks, the declared values, the signals, the questions and documents
   asked; can they tell in ten seconds what is in, what is missing and what the law asks, with the law
   behind «?». The bodies' desks, being off, are read through their page models by script (`agency.ts` and the desk's
   page model) for the same files: what an inspector of Россельхознадзор or Роспотребнадзор would see when the owner
   switches them on, listed, never built.
4. **Bans and measures on a file:** goods and origin under a ban t6 found in force (the file says so with its act); on
   the local stack, after a lift, it goes; anti-dumping by a named producer and by another; a national rate on an origin
   from an unfriendly state and one from a friendly one.
5. **Worked examples** (a local script, then the hosted sandbox): every Incoterms rule; invoices in USD, EUR and CNY, and
   one in two currencies; freight and insurance in another currency; a D rule with costs after import shown apart; DDP;
   a preference with its certificate and with the claim failing; a VAT exemption; excise; a customs fee at each band's
   edge. Each: the customs value, duty, VAT and fee worked by hand at the sheet's rate and day, against the sheet, to the
   kopeck. On the local stack, approve on one day and file the next: which rate the sheet keeps.
6. **The declaration sheet against the ДТ form** (Решение Комиссии ТС № 257, the form and its instruction, as the library
   holds them, and the classifiers of Решение № 378): box by box, every графа Sila fills (`filing.ts` `sheetRows`,
   `SHEET_GROUPS`), every one it leaves, the values, box 44's documents and their codes, ДТС-1 against Решение Коллегии
   № 160; «Скачать товары» opened in Russian Excel and set against box 31, 33, 35, 38, 42.
7. **What customs is never shown:** the owner's removals (import prices, the export declaration's card, the post's
   notice settings, the look-up by number, the package screen) gone from every customs screen, e-mail and PDF.
Hand back `t7.md` and `t7/expected.csv` with each line's result.

**t8, volume, time, every message and production settings (the hosted sandbox for a small volume step; the local stack
for the rest).** On the hosted sandbox, once, at a quiet hour (outside 09:00 to 19:00 Moscow time, never while the owner
demos): one volume brokerage and one volume importer of your own, every address on `.example` (kept, never sent), 25
then 50 files built through the API at a steady pace, each list and the biggest file opened and timed; stop where a page
takes over 3 seconds (after the first, cold request) or errors appear. Then on the local stack:
1. **Data at size:** `npm run scale -- prepare --files 500 --people 50`, the same grown for an importer (500 files, 200
   suppliers), a customs post (2,000 shared files), Sila's admin (300 companies waiting); `npm run scale -- measure` and a
   load run as the nightly job does it (`npm run load`).
2. **Every list at size,** as its party: time, paging, sort, search, filters, the counts against the
   list.
3. **One big file:** 3,000 goods lines by the API, one of 5,000 with 500-character
   descriptions: the file, the sheet, the checks, «Скачать товары», the PDFs; a 40-page invoice PDF through the reader; a
   file with 200 documents and 1,000 history entries.
4. **Every message once:** the mail register from `mail.ts` (42 kinds, link and seat forms) and `templates.ts` (15
   account e-mails: confirm, reset, invitation, claim, join confirm, join invitation, join refused, signing code, e-mail
   change, e-mail changed, someone registering with your address, password changed, retention, the hour's limit,
   two-step sign-in), in Russian and English; mark what t1 to t7 met; meet the rest here through
   `GET /api/test/mail?to=<address>`.
5. **The clock forward** (the ways of "Where"): a power of attorney running out and its reminder; D/A maturity and
   protest; a credit's expiry passing and one falling on a day off (the January holidays, 20 February 2027 worked); a
   request link expiring; the daily digest at its hour; the retention mail; a deadline at Moscow's midnight and at a
   post in another zone.
6. **Changes to the law reaching files,** as Sila's admin: a regulation change accepted, a ban published and lifted, a
   rule added and turned off: every open file it touches is told, and only those.
7. **Production settings:** `SANDBOX=off`, `NODE_ENV=production` with what `server/src/config.ts` requires of production
   (`TRUST_PROXY`, `HOST_COUNTRY=RU` or `RU_PROXY`, `STORAGE_LIMIT_MB`, `MAIL_TRANSPORT=smtp`, `CLAMAV` given): the test
   bank gone, a link used by someone else refused, the link's code asked, the mail view without texts, an upload with
   active content refused; and what the configuration refuses (gmail in production, `TEST_ROUTES`).
Hand back `t8.md` with the measurements as tables and the mail register, each row met or not.

**t9, ready for real work: the product's side (the local stack; the hosted sandbox only to confirm).** Not the
infrastructure: where Sila is hosted, backups, uptime and the move to hosting in Russia are out of scope (the owner, 2
January 2027). What a broker and an importer meet when they run their real trade through Sila every day:
1. **The handoff to the broker's declaration software.** The broker files in its own program (Альта-ГТД,
   ВЭД-Декларант and the like) from Sila's declaration sheet. For rows 1, 5, 17, 23 and 24: box by box, whether the
   sheet gives each value in a form the broker can take over as it is (copy, «Скачать товары», the PDF), or whether it
   has to be retyped; against the FCS's published electronic format of the ДТ, whether the goods' boxes could be taken
   in by file. Count the boxes retyped and time it. A box retyped is `Вид: мешает` or a gap.
2. **A broker's day at real volume.** One broker with 30 clients and 20 open files: the desk shows what to do now and in
   what order; the same supplier across clients; the mail and notifications each seat gets in a day (counted: a flood is
   a finding); finding one file by its ДТ number, invoice number, container or plate.
3. **After release.** A correction of the ДТ after release (КДТ, Решение Коллегии ЕЭК № 289): what Sila lets the broker
   record and who is told; customs' request for documents after release (ТК ЕАЭС ст. 325, customs control after
   release): can the file give every document, the history and who confirmed each value, for the years the law keeps
   them (find and cite the period)?
4. **What a sign-off weighs.** Every act Sila records as confirmed, approved or signed: what it is in law (a click under
   the account's sign-in, or a qualified signature under 63-ФЗ), and that no screen calls a click a signature.
5. **A company's data out.** An importer leaving, a client changing broker, a broker ending a client: the files, the
   documents and the history handed over or downloaded; what the other party keeps.
6. **When something fails.** An upload refused, the reader not answering, a link expired, a page erroring: what the
   party sees, whether it knows what to do, and how it reaches Sila's team.

Hand back `t9.md` with the handoff table (box, taken over or retyped, seconds) and the counts.

**The verifier** (a tenth agent, after the nine hand in) takes every критично and высокая card and tries to refute it
from its text alone (`AUDIT-PROMPT-3.md` §8.10): the screen or e-mail quote retaken on a clean file, the catalogue key
found by `grep`, the norm re-read at its source in the edition in force, the `path:line` opened at the audited commit
and at the branch head, the rule confirmed as the rule and not one symptom of it. Verdict per card: подтверждено,
исправлено (rewritten), опровергнуто (with what it saw), уже исправлено на ветке. Only confirmed cards reach the report
as defects; it also checks a tenth of the passes.

## What to hand back
In `docs/build/audit/<date>-a-z/`, in Russian (code, paths and commands as they are), committed by the lead on its own
branch (`audit/ru-az-<date>`) with `[skip render]`; nothing else is committed.
- Per workstream, `agents/<ws>/`: `FINDINGS.md` (at the top what was covered and not, then the cards most severe first,
  the proposals for the owner, the passes, "Не охвачено и почему", at most five questions for the owner),
  `REGISTER-<ws>.csv` (one row per card, every field), `STEPS-<ws>.csv` (the step log), `shots/` (only the
  changed windows), `mail/` (each e-mail as received), `repro/`; t6 to t9 their tables.
- Consolidated by the lead:
  1. `REPORT.html`: one self-contained page, searchable and filtered by kind, severity,
     party, workstream, set-up row and window. The cover: the commit audited and the branch head, what the sandbox ran,
     the cards by kind and severity, the rows run to the end, what was left out. Then, **as if launching**: each area
     (joining, company and people, brokers and clients, money, each payment, each mode, customs, the admin, the law and
     the tariff, messages, access, production settings) ready or not ready, with the card IDs that stop it; and the verdict for
     industrial shipments against `PRACTICE.md` §10, each criterion met or not, with the card IDs; the ten most
     important findings; the gaps; what was re-checked (holds, reopens); the proposals; the questions for the owner (at
     most five, each one plain line with an example); not covered and why.
  2. `REGISTER.csv`: one row per card, every field of the card in the order of the table above, then three blank columns
     for the developers: `status`, `fixed_in`, `note`.
  3. `BY-FILE.csv`: `path`, `function`, the card IDs.
  4. `STEPS.csv`: every workstream's step log together; `CHANGED-WINDOWS.md` with the lead's verdict on each, the
     approved and the audited picture side by side; `VERDICTS.csv`: the verifier's.
  5. `COMPANIES.md`: the audit's companies, people and files on the hosted sandbox, for the owner to keep or remove.
  6. `BASELINE.md`.
- End with: rows run to the end, counts by severity and kind, the ten most important findings.

## Appendix: commands
```sh
curl -s https://sila-ru.onrender.com/api/health                 # the commit the sandbox runs; nothing else by script on it
git rev-parse HEAD; git show <commit>:<path>                    # the branch head; a file at the audited commit
node server/scripts/check-home.mjs                              # no other market's names
node server/scripts/check-screens.mjs                           # the owner's removals stay out
node server/scripts/check-facts.mjs                             # facts worked out by hand
grep -rn "<the words>" web/src/lib/sila/msg-catalogue.ts web/src/lib/sila/*-ui.ts   # a sentence to its key
grep -rn "<key>" web/src                                        # a key to every place that says it
node server/scripts/test.mjs core <file>                        # one test file, to reproduce a rule's answer (local)
npx tsx server/scripts/sim/corpus.ts --rescore                  # the reader on its simulated documents (local; rewrites kept scores: only on a copy)
PACK_DAY=<day> node <your folder>/ru-01-05.cjs <out dir>         # a pack with your own parties
npm run scale -- prepare --files 500 --people 50                # local test database only
npm run load                                                    # local
SNAP=<dir> node web/tests/e2e-live/screens-snap.cjs             # every page pictured, laptop and phone (local, lead)
python3 web/tests/e2e-live/screens-diff.py <approved> <audited>  # the pages that differ, side by side (lead)
git log --oneline --grep "audit 3"                              # the third audit's fixes
```
