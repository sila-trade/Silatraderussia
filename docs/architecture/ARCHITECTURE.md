# Sila architecture

How the product is built: what runs where, how a change travels from a click to the database and back to every screen
that shows it, and what keeps it safe. Decisions and their reasons are in `docs/adr/`. Progress is in
`docs/build/STATUS.md`. The functions themselves are listed in `research/22_FUNCTIONAL_SPEC.md`.

## 1. Shape

```
             browser (Next.js static build, live mode)
             │  same screens as the demo; the same rules run locally for instant feedback
             │  cookie session · CSRF header · SSE for changes
             ▼
   ┌──────────────── app server (Node 22, Fastify) ────────────────┐
   │  /api/auth/*      accounts, sessions, invitations, links      │
   │  /api/state       the viewer's slice of the world             │
   │  /api/commands/*  every change, through the shared rules      │
   │  /api/blobs       uploads: SHA-256 of the bytes, then stored  │
   │  /api/ref/*       tariff, document rules, agencies, posts     │
   │  /api/events      server-sent events: which files changed     │
   │  /*               the live web build (same origin)            │
   │  worker loop      e-mail outbox, link expiry, monitoring      │
   └───────────────┬───────────────────────────────┬───────────────┘
                   ▼                               ▼
           PostgreSQL (Neon in               object storage
           development and staging;          (Postgres chunks first,
           Russia for production data)        S3-compatible later)

   Keycloak 26 (realm `sila`): people's sign-in, second factor and passkeys; the browser signs in on its pages and the
   app server is its OpenID Connect client (section 6)
```

One deployable: the app server serves the API and the live web build from one origin, so the session cookie is
first-party and never crosses sites. In production it runs as two web instances and a worker from the same image
(`ROLE=web`, `ROLE=worker`), with Keycloak, PostgreSQL, the OCR and ClamAV beside them (section 19). The demo stays a
separate static site and keeps working with no server.

## 2. The rules are one codebase

The rules (document checklist, checks, policy, agencies, tariff, bank terms, valuation, signals) live in
`web/src/lib/sila/` and run unchanged in the browser and on the server. They are plain TypeScript with no React, no
browser APIs and no I/O; a CI check fails the build if anything in the core imports React, Next or `window`.

The core has three parts:

| Part | Files | What it is |
|---|---|---|
| Model | `types.ts`, `catalog.ts`, `library.ts`, `process.ts` | The objects and the reference lists |
| Rules | `engine.ts`, `agency.ts`, `bank.ts`, `signals.ts`, `valuation.ts`, `tariff.ts`, `kyb.ts`, `guide.ts`, `wco.ts` | Pure functions over a `State` |
| Actions | `actions.ts`, `policy.ts` | Every change: `(st, actor, ...args) → result`, each checking `policy.ts` first |

`store.ts` is the browser shell around the actions: in the demo it keeps the state in `localStorage`; in live mode it
applies the action to the screen's copy for instant feedback and sends it to the server, whose answer wins.

The clock, identifiers and hashing come from `env.ts`. The browser uses the demo's defaults; the server installs the
real ones (the server clock, random identifiers from a CSPRNG, SHA-256), so history hashes and fingerprints are real.

## 3. A change, end to end

```
POST /api/commands/submitDocument   { id: <idempotency key>, args: [...] }
 1  session → user → seat (the person and organisation acting) → actor; a request link acts as its one party on its one file
 2  arguments validated (Zod); the command's name must be on the list the seat's workspace may send
 3  load the slice the command needs (§4) inside a transaction
 4  run the same action the browser ran, with the server's clock and identifiers
 5  diff the slice before and after → rows inserted, updated, deleted
 6  write them; every updated aggregate row carries `version = version + 1 WHERE version = <read>`; a conflict rolls back
    and the command re-runs on fresh data (three tries)
 7  record the command (who, which session, arguments, result, rows touched) in the command log, and one ledger event per
    history it touched (§13); the e-mails it queued go to the outbox in the same transaction
 8  commit → publish "changed" to the organisations whose data moved (SSE) → the worker sends the e-mails
```

A command the rules refuse changes nothing and returns `changed: false`; one that names a missing file returns 404; one
the seat may not send returns 403. The same idempotency key returns the first answer again.

## 4. Data

PostgreSQL. Each kind of object the rules use is a table with its key, its object as JSONB, a `version`, and the columns
the queries filter on, written from the object on every save:

| Table | Indexed columns | Notes |
|---|---|---|
| `shipments` | `parties text[]` (GIN), `importer`, `broker`, `post`, `shared`, `agencies int[]` (GIN), `stage`, `eta`, `created_at` | The file aggregate: checklist, checks, declaration, customs and agency sides, history |
| `docs` | `shipment`, `type`, `number`, `submitted_by`, `fingerprint`, `supersedes` | Documents; a new version is a new row |
| `requests` | `shipment`, `from_org`, `to_org`, `state`, `token_hash` (unique) | Request links; the link's token is looked up by its hash |
| `orgs`, `people` | `kind`; `org`, `user_id`, `email` | People are seats: one person per organisation a user works for |
| `mandates`, `papers`, `verifications`, `reviews`, `bank_sets`, `measures` | their owners and states | |
| `notices`, `messages`, `mails`, `audit` | owner, time | Append-mostly; `audit` is append-only (a trigger refuses updates and deletes) |
| `rules`, `posts` | | Reference data the rules read; changes go through commands |

Accounts and infrastructure are ordinary relational tables: `users`, `sessions`, `auth_tokens`, `rate_limits`,
`commands`, `outbox`, `blobs`, `blob_chunks`, and the reference-data tables (`ref_tariff_*`).

**Slices.** A command loads only what it reads: the file, its documents, requests, reviews and bank sets; the
organisations on it and their people; the importer's mandates and company papers; the rules, posts and measures; and
the files the cross-file checks compare against, found by index (the same invoice number or inspection report
elsewhere, the importer's earlier released imports). Commands about a company (a verification decided, a bank account
changed) load the company and the files it is on.

**Why aggregates in JSONB.** The rules already work on whole files; storing a file as one versioned row keeps their
invariants in one place, makes the optimistic version check exact, and needs no object-relational mapping that could
drift from the browser. Everything a query needs is a real column with an index. If a field later needs relational
treatment (reporting, cross-file analytics) it gets a column or a read table written on save, not a rewrite.

## 5. Who sees what

`GET /api/state` returns the viewer's slice in the same `State` shape the screens already read:

| Viewer | Files | Also |
|---|---|---|
| Trading company, brokerage | Files it is a party to (`parties @> {org}`) | Its people, mandates, papers, verifications, notices, messages; the public directory (brokers, banks, carriers, agencies, customs); other companies' people without e-mail addresses |
| Customs officer | Files shared with customs at the officer's post and the posts the desk shows (all posts for the pre-arrival desk); how many are open at each post | The post's people, settings and audit |
| Agency | Shared files whose goods it approves (`agencies && {its numbers}`), at the person's post and the posts the desk shows; how many it still acts on at each post | Its measures |
| Sila operator | Everything | Verifications, monitoring, the mail outbox, the audit log |
| Request link | The one file, as its one party | Nothing else |

Within those files, a document reaches the importer first; everyone else sees it once the importer releases it to them
(docs/adr/0014), unless the rules of the step give it to them: its sender and issuer, an eBL's holders, the bank a
credit or collection presents it to, the broker for the importer's company papers. The rest is left out of the slice
with the document: the checks that read it, Sila's reads on it, the goods lines an unseen invoice set, the bill of
lading's draft. `viewFor` in the rules core does it, so the demo's screens show the same.

Request tokens are shown only to the company that sent the request. Bank sets only to their maker and the importer's
side. Document files are served only to viewers who see a document that carries them (`seesDoc`).

A screen holds its slice and is brought up to date from what changed. A change tells each screen that sees it what to
fetch again (`/api/events`, and the answer to the command that made it; `http/refresh.ts`): the files it changed, and
what the screen's own lists (notices, messages, e-mails, the history) gained since its last read
(`/api/state?only=…&since=…`; each read returns the moment to ask from, a minute before it, so a write still committing
as it was taken comes again). The screen merges them into what it holds (`merge.ts` in the rules core): the files' rows
replaced, the lists' new rows added by id and cut to the length the whole slice carries, the rest that isn't one file's
(appointments, papers) as the whole slice has it. A change that writes a company or a person, Sila's rules or the
posts, takes a row out of a list, names more than 20 files or one the viewer doesn't see, is fetched whole, and so is
any change ten minutes after the last whole read. Who is on each file is read from the file's columns, not from its
document. Every step of the server tests that run commands checks, for every company, that the merged slice is the
whole slice read again (`test/delta.ts`).

A whole slice is the same for everyone at a company's desk but for each person's notices and a head of post's monthly
briefs. It is kept for the desk for a minute at most and handed to its next person, with that person's own part read
for them (`http/kept.ts`), until the desk hears of a change (every instance hears every change, quiet ones too, and
where it was made before the answer goes) or the command log holds a command touching the desk written after the slice
was read (by its transaction, whatever process wrote it). Building one works out each file's agencies and who uses each
kind of its documents once, not once per checklist line, and names each set of tariff lines once.

Measured on a brokerage of 500 files and 50 people working at once (A9): a whole slice is 8 MB and 0.2-0.4 s to
build; a changed file with what the lists gained, 40 KB and 20 ms of the database's time; 209 reads a second where
whole slices allowed 6, and whole slices themselves 16 a second.

## 6. Accounts and access

Decision record: [ADR 0015](../adr/0015-keycloak.md) (replaces 0004).

- **Signing in is Keycloak's.** The realm `sila` (`infra/keycloak/realm-sila.json`, imported on start) holds each
  person's sign-in: the e-mail address or a staff username, the password (its policy: 12 to 200 characters, not the
  address, not one character repeated, not a common password), the authenticator code with recovery codes, passkeys,
  and brute-force protection. Its pages wear Sila's look in Russian and English (`infra/keycloak/themes/sila`). Sila's
  database maps each Keycloak user (`kc_id`) to a Sila user and keeps everything else: companies, people, seats, switches.
- **The app server is the OpenID Connect client** (`server/src/auth/oidc.ts`, `routes/oidc.ts`): the authorization code
  flow with PKCE, the flow bound to the browser by a cookie, the ID token checked (issuer, audience, nonce, expiry, the
  realm's keys). It then opens a Sila session as before: a server-side row, a random token in an `HttpOnly`, `Secure`,
  `SameSite=Lax` cookie, a CSRF header on every write, 12 hours or 30 idle minutes at customs and Sila. The session keeps
  Keycloak's refresh token sealed and checks it every five minutes (`auth/kc-session.ts`); Keycloak's back channel ends
  it at once when the person is signed out or disabled there; signing out of Sila signs out of Keycloak.
- **Accounts are made by Sila** (`auth/accounts.ts`, through Keycloak's admin API as the `sila-server` client):
  registering a company, accepting an invitation, finishing sign-up from a request link, confirming an address and
  resetting a password stay Sila's pages and e-mails, and each ends on Keycloak's sign-in with the address filled in.
  Changing the password, the authenticator, recovery codes and passkeys are Keycloak's own steps, opened from the
  account page and brought back to it.
- **The second factor.** The authenticator code is optional for everyone: each person turns it on, or off, from the
  account page, and Keycloak then asks for it at every sign-in. A passkey sign-in counts as two.
- **Accounts from before Keycloak** moved to it with their password hashes and authenticator secrets, so nobody reset
  anything; what sign-in kept before it is gone from Sila's database (migration 0031).
- **Seats.** A user works as a person at an organisation. A user with seats at several organisations picks one; the seat
  decides the workspace (trading, brokerage, customs, agency, Sila).
- **Registration** creates the company, its first person (an admin) and the user together, then queues the company for
  Sila's verification. **Invitations** (a colleague, a customs officer by the head of the post, a client by its broker)
  are e-mailed links that set the password and bind the seat.
- **Request links** carry a 128-bit random token, stored hashed and in clear for the sender to show again; a link acts
  as one party on one file and stops when the file is cancelled or the request is done. Finishing sign-up from a link
  binds the new account to that party.
- **Policy** is `policy.ts`, the same table the screens use. The server also refuses suspended companies, people who
  left, and commands outside the seat's workspace.
- **Rate limits**: Keycloak's brute-force protection on sign-in; Sila's own on registration, reset and link use, kept
  in Postgres so they hold across instances.

## 7. Documents and files

Uploads go to `POST /api/blobs`: size and type checked against the bytes, SHA-256 computed while streaming, stored once
per hash. The document's fingerprint is that hash. Until a reader clears the bar for a document type (`research/21`,
gate G2), live mode takes the document's fields by structured entry from the sender, prefilled from
the file, and the sender confirms them; nothing is invented. Documents Sila produces (the declaration sheet, bank sets,
the WCO dataset) are generated from confirmed fields.

## 8. Reference data

The ТН ВЭД ЕАЭС tariff (`web/public/data/ru-tariff.json`: headings, lines, duty, measures, decrees) is imported into
`ref_tariff_*` tables with a version and its source; the API serves lookups and the browser keeps using the same
file for instant checks. Document rules, posts and agency measures are rows the admin, the heads of posts and the
agencies change through commands, each change in the audit log.

## 9. Notifications and e-mail

Notices are rows the rules write for organisations (and posts or people at customs). E-mails go into the outbox in the
same transaction as the change; the worker sends them through the provider adapter (`log` until a provider is chosen,
then SMTP or an API with delivery records), once: each is claimed (`sending`) and committed before it goes and marked as
soon as it went, so a stop or a restart never sends it twice. Only one that surely didn't go (refused, or the connection
never opened) is tried again; one the provider may have taken without answering is kept as `unsure`, shown to Sila's
admin and not sent again (`server/src/mail/once.ts`). Open screens hear `changed` over SSE and refresh their slice.

## 10. Environments

| Environment | Runs on | Database | Data |
|---|---|---|---|
| Local / tests | This container or a laptop, with Keycloak beside the app server | Local PostgreSQL | Fixtures |
| CI | GitHub Actions, Keycloak in a container with the realm from `infra/keycloak` | PostgreSQL service container | Fixtures |
| Staging | Render (app server) | Neon, Frankfurt | Synthetic and demo scenarios only |
| Rehearsal | This container, from `infra/stack` (section 19) | PostgreSQL in the stack, Sila and Keycloak apart | Fixtures |
| Production | Russia (gate G1; 152-ФЗ), from `infra/stack` | PostgreSQL in Russia, two sites | Real |

Configuration is environment variables only (`server/.env.example`); secrets never enter git.

## 11. Security baseline

TLS everywhere; secure headers; strict content security policy on the live build; sign-in, passwords and the second
factor at Keycloak (brute-force protection, password policy); hashed session and link tokens; optional MFA for everyone; CSRF header; rate limits; parameterised SQL only; JSON size limits; upload type and
size checks; append-only audit; least-privilege database role for the app (it owns nothing: section 19); secrets from the environment; dependency and
secret scanning in CI. No real customer data before gate G1 (hosting in Russia, penetration test, the personal-data assessment).

## 12. Scaling

The app server is stateless (sessions, rate limits, idempotency and the outbox are in Postgres), so it scales
horizontally; with `BUS=pg` the SSE fan-out and the mailer's wake-up go through Postgres `LISTEN/NOTIFY`, so a change
made on one instance reaches the screens open on every other. Commands touch one file at a time and lock nothing but the
rows they write; a command that loses a race to another writer runs again on what that writer left, up to six times
with a short random pause. Measured (`npm run load`, people reading their state, checking who they are and marking
notices read): one process serves about 210 requests a second (p95 82 ms with 10 people at once, 312 ms with 50); two
instances on the same four-core machine as Postgres served 80 people at once at about 290 a second, p95 under 530 ms,
with no errors. The heavy reads (the state slice) are indexed by party, post
and agency, and carry the files still moving and those finished within 90 days; an older file comes when its page asks
for it by its address, and the whole history when a list asks for it (`/api/state?files=…`, `?history=1`). A customs
or agency desk reads the files at the posts its location shows and its person's own (`?posts=…`, `deskPosts`), and is
told how many open files each post has, counted from columns written on each save (an agency's from `agencies_live`,
its `agencyLive` on every file); a number looked up is found at any post (`/api/lookup`), matched on what the desk
sees of each file, and the files found are asked for by name. Large tables (`audit`, `notices`, `commands`) are
partitioned by month when they need it. Files move from Postgres chunks to object storage behind the same adapter.

Each night the build plan's load targets are held on ten times a brokerage's starting data (`.github/workflows/load.yml`:
500 open files and 50 people, one web instance): 10 operations a second for five minutes and 100 a second for 30
seconds, each kind of request's p95 under 300 ms, or the run fails. On this four-core machine: 10 a second, p95 35 ms;
100 a second, p95 42 ms.

## 13. Evidence ledger and anchoring

Decision record: [ADR 0009](../adr/0009-evidence-ledger-and-anchoring.md).

| Part | Where | What it does |
|---|---|---|
| Events | `server/src/ledger/events.ts`, table `ledger_events` | One event per history a command touches (`file:<id>` or `org:<id>`), written in the command's transaction: rows by content hash, documents by fingerprint, linked to the history's previous event |
| Batches | `server/src/ledger/batch.ts`, table `ledger_batches` | Every `LEDGER_BATCH_SECONDS`, the waiting events become an RFC 6962 Merkle tree whose root links to the previous root |
| Anchoring | `server/src/ledger/anchor.ts`, `contracts/contracts/SilaAnchor.sol` | Each root, in order, on a public EVM chain; lost receipts recovered from the contract; off unless `ANCHOR_*` is set |
| Proofs | `GET /api/ledger/proof?file=<sha256>`, `/api/ledger/batches` (public); `/api/ledger/history/<chain>` (parties); `/api/ledger/check` (Sila) | What a verifier needs, without an account; the integrity check compares every row with its last recorded digest |
| Shared code | `web/src/lib/ledger` | Canonical JSON, tagged hashes, Merkle proofs and bundle checks, imported by the server and the public verifier alike |
| Title on chain | `contracts/` (TradeTrust 5.5.2, published bytecode) | The eBL's life on a corridor that asks for it, with TradeTrust's own contracts |

Operators run `npm run ledger -- check | batch | proof <sha256> | genesis` in `server/`.

## 14. eBLs between platforms

Decision record: [ADR 0010](../adr/0010-ebl-interop-dcsa-pint.md).

| Part | Where | What it does |
|---|---|---|
| DCSA's schemas | `server/src/dcsa/spec/`, `schema.ts` | PINT 3.0.0, Issuance and Surrender 3.0.2 as published, compiled with Ajv; every envelope in or out is checked against them |
| Transport document | `server/src/dcsa/td.ts` | A bill issued in Sila as DCSA's transport document, or the list of what it still needs |
| Signatures | `server/src/dcsa/jws.ts` | JWS compact, keys by JWK thumbprint, checksums of RFC 8785 canonical JSON |
| Receiving | `POST /api/dcsa/v3/envelopes`, `PUT …/additional-documents/{checksum}`, `PUT …/finish-transfer`, `POST /api/dcsa/v3/receiver-validation` | Each platform with its own key; signed answers (RECE, DUPE, BSIG, BENV, INCD, MDOC, DISE) |
| Sending | `server/src/dcsa/pint.ts` (`deliver`), `worker.ts`, outbox rows of kind `pint` | The envelope built once and kept; retried while the other platform is unreachable; recorded through the rules on its signed answer; a surrender to the carrier on its platform goes the same way |
| Carriers | `server/src/dcsa/carrier.ts`, `PUT /api/dcsa/v3/ebl-issuance-requests`, `POST /api/dcsa/v3/ebl-surrender-responses`, outbox rows of kind `dcsa`, table `dcsa_requests` | A connected carrier issues into Sila and is told the outcome; surrenders and switches to paper go to it and its one answer is recorded |
| For the holder | `/api/dcsa/platforms`, `/api/dcsa/ready`, `/api/dcsa/receiver` | Where an eBL can go, what it still needs, and who a code names on the other platform |
| For Sila | `/api/dcsa/jwks` (public), `/api/dcsa/partners`, `/api/dcsa/retry` | Sila's public key for partners; platforms and stuck transfers |

Operators onboard platforms and carriers with `npm run dcsa -- add-platform | add-carrier | add-key | outbound | new-inbound | partners | retry` in `server/`.

## 15. Signatures

Decision record: [ADR 0011](../adr/0011-signatures.md).

| Part | Where | What it does |
|---|---|---|
| Statement and proof | `server/src/auth/signing.ts`, `POST /api/sign/begin`, `POST /api/sign/finish`, table `signatures` | The screen's statement hashed with the signer and time. A person in a seat signs by signing in again at Keycloak for it (`GET /api/sign/idp/start`, `prompt=login`, the nonce made from the digest); the ID token Keycloak returns, with the realm key that signed it, is the evidence. On a link, the typed name |
| With the act | `routes/api.ts`, `core/execute.ts`, `SIGNED` in `web/src/lib/sila/actions.ts` | A signed act needs its signature; used once in the act's transaction and named in the ledger event |
| In the browser | `web/src/lib/live/sign.ts`, `components/sign-drawer.tsx` | The signing step: the statement, Keycloak's sign-in in a window of its own (it posts back when done), and the signature held for the act it confirms |

## 16. Reading documents

Decision record: [ADR 0012](../adr/0012-reader.md). Scope: research/21.

| Part | Where | What it does |
|---|---|---|
| Fields | `server/src/reader/fields.ts`, `DOC_GROUPS` in `web/src/lib/sila/catalog.ts` | Each type's fields as a tool for the model; the comparison with what the sender stated; what goes on a form |
| Provider | `server/src/reader/claude.ts` | Anthropic's Messages API at `ANTHROPIC_BASE_URL` (the in-country gateway in production); the answer checked against the tool's schema |
| Measuring | `server/src/reader/reader.ts`, outbox rows of kind `reader`, table `readings` | Every document stated from a file read once and compared field by field |
| On the form | `POST /api/reader/read`, `web/src/lib/live/reader.ts`, `components/sila/entry.tsx` | For a type Sila turned on: the values laid on the form, low-confidence fields marked |
| For Sila | `GET /api/reader/stats`, `POST /api/reader/mode`, table `reader_types`, Admin › Reading documents | Accuracy per type; turning a type onto forms once it clears the bar |
| Harness | `npm run reader-samples -- <dir>`, `npm run reader-eval -- <dir>` | Synthetic labelled documents; a reader's accuracy over a labelled set |


## 17. Reference data and screening

Decision record: [ADR 0013](../adr/0013-reference-data-and-screening.md).

| Part | Where | What it does |
|---|---|---|
| Fetching | `server/src/lib/get.ts` | GET with a time limit and size cap, following redirects, through the environment's proxy when it has one |
| Sanctions lists | `server/src/screening/lists.ts`, tables `sanction_lists`, `sanction_entries` | UN, EU and US SDN lists parsed element by element; each list's version kept with its publication date and hash |
| Matching | `server/src/screening/match.ts` | Folding, legal forms and particles, transliteration skeletons; word-by-word rules with the matched words kept, no score; an index by word, skeleton and prefix |
| Screening | `server/src/screening/screening.ts`, tables `screened`, `sanction_hits`, command `screened` | Who is due (new, renamed, or lists changed); a possible match raised once, to the verification's evidence or as an alert |
| For Sila | `GET /api/screening`, `POST /api/screening/run`, Admin › Monitoring › Sanctions lists | Each list's state and errors; screening now |
| Registry check | `server/src/registries/gleif.ts`, `GET /api/registries/lei` | The Global LEI register's record for a company, with its registration authority named |
| Benchmarks | `server/src/reference/comtrade.ts`, table `ref_benchmarks`, `State.benchmarks` | The exporters' exports to Russia per product and origin from UN Comtrade, for the goods lines on files; read by `valuationOf` |
| Tariff | `server/src/reference/tariff.ts`, tables `ref_tariff_versions`, `ref_tariff_lines` | The tariff file the rules read, imported as the active version when the server starts (by its SHA-256); `GET /api/ref/tariff`, `/api/ref/tariff-version` |
| Tariff refresh | `scripts/tariff/ru/build.sh` (`npm run ref:tariff`) | The ТН ВЭД ЕАЭС tariff from the EEC's chapter files, with the measure marks, the conformity lists and the preferences, compiled into the file the rules read |
| Document rules | `server/src/reference/rules.ts`, `publishRules` in the core | The release's rules published into the database on start whenever it doesn't hold them (added, updated, retired; Sila admin's on/off and own rules kept), audited and in the ledger; posts whose head signed hear of new rules to sign |
| Exchange rates | `server/src/reference/fx.ts`, table `ref_fx_rates`, `State.fx` | The Bank of Russia's daily table (cbr.ru), kept by day; installed in the rules (`setRates`) on the server and in each browser. An amount in a currency without a rate has no value in roubles: no estimate, no comparison |
| Countries | `web/src/lib/sila/countries.ts`, `server/scripts/countries.mjs` | ISO 3166-1, English and Russian names from CLDR |
| Schedule | `server/src/main.ts` | Lists checked every 2 minutes for being due (daily), screening right after; benchmarks every 10 minutes, a few at a time; exchange rates hourly for a day not yet fetched |
| Keeping up | `server/src/ops/status.ts`, `GET /api/health/jobs`, `GET /api/ops`, Admin › Monitoring › System | Outbox items overdue, ledger events waiting for a batch and batches for their anchor, lists not checked, rates older than four days, no active tariff version or one read more than four months ago, rules that differ from the release; 503 for an uptime monitor (Render's own health check stays `/api/health`) |

## 18. The regulation watcher

Decision record: [ADR 0016](../adr/0016-regulation-watcher.md).

| Part | Where | What it does |
|---|---|---|
| Sources | `server/src/regulation/sources.ts` | The government sources the document rules cite: the wordings in force on pravo.gov.ru, the EAEU's acts and their amendments on its legal portal, the FCS's and Rosselkhoznadzor's pages; for each, the rules that cite it and the markers where its content runs |
| Reading | `server/src/regulation/watch.ts`, table `reg_sources` | A page read into lines (a table row a line; menus, scripts and counters out), cut to its content, compared with the last read line by line; a document by its bytes; the first read a baseline; a failure keeps the last good read, with why |
| A change | command `regulationChanged`, table `reg_changes`, `State.regChanges` | The lines the source says now and no longer says, to Sila's admin; seen by Sila only (`viewFor`) |
| The decision | command `decideRegChange` (signed), `canReviewRegulation` in `policy.ts` | Sila's reviewer: no change to the rules, or the rules changed for it, and why; audited and in the ledger |
| For Sila | Admin › Document rules (the changes first, then Sources), `GET /api/regulation`, `POST /api/regulation/check` | Each source's last read and error; reading them all now |
| Schedule | `server/src/main.ts`, `REGULATION_WATCH`, `REGULATION_WATCH_EVERY_HOURS` (168), `REGULATION_MIRROR` | Due sources read every 10 minutes' check: a week apart (a day with 24), six hours after a failure |
| Keeping up | `server/src/ops/status.ts` | Each source read within twice its interval without an error; the changes waiting for a reviewer |

## 19. Production

The production setup (`infra/stack/compose.yaml`): one definition that runs on any host with Docker, rehearsed on 25
October 2026 (`docs/build/PREPARATION.md`, A1–A12). Staging stays on Render until the host in Russia is chosen.

```
                          browser
                             │ HTTPS (Let's Encrypt; Caddy's own CA in a rehearsal)
             ┌───────────── Caddy ──────────────┐
             │ SILA_HOST              SIGNIN_HOST│  a page that retries while nothing behind it answers
             ▼                                  ▼
   web ×2 (ROLE=web)                       Keycloak 26 ──── its own database
   the API and the live build              (KC_CACHE=local, one instance)
             │   changes between them through Postgres (BUS=pg)
   worker (ROLE=worker): the outbox, the daily round, screening, the feeds, the ledger, readings
             │                    │                   │
     PostgreSQL 16          OCR (rules reader)     ClamAV (every upload)
     sila · keycloak
     log archived ──► backup: nightly exports and base backups, encrypted to a key held off the host
   monitor: every web instance, stuck jobs, the sign-in, 5xx at the front end, last night's backup ──► webhook
```

| # | Decision | Where |
|---|---|---|
| A1 | Requests and the background work in separate processes from one image: two web instances (`ROLE=web`) and one worker (`ROLE=worker`). The worker has no port; whether it keeps up is the web's `/api/health/jobs`. A web instance can stop at any time: Caddy sends its requests to the other and retries a request that couldn't reach it | `compose.yaml` |
| A2 | Sila and Keycloak in separate databases. Four logins (`db/init.sh`): `sila_owner` owns Sila's schema and the migrations run under it, as a one-shot step before the app starts; `sila_app` serves, with rights on rows only, granted after every migration (`server/src/db/roles.ts`): it can't alter a table or drop, switch off or get round an append-only guard, and on those tables has only what each guard lets through (security finding O1); `sila_backup` reads everything and takes base backups; `keycloak` owns Keycloak's database | `db/init.sh`, `server/src/db/roles.ts`, `db-roles.test.ts` |
| A3 | One definition of the deployment: app, worker, Keycloak, PostgreSQL, OCR, ClamAV, Caddy, backups and the monitor. The stack's settings and secrets in `infra/stack/.env.example`, the app's in `server/.env.example` | `infra/stack/` |
| A4 | The write-ahead log archived as each segment closes (at most five minutes apart); each night an export of each database and a base backup; every piece encrypted with age to a public key whose private half stays off the host; kept 30 days; `BACKUP_SYNC` copies them off the host. `backup/drill.sh` restores the newest export into an empty database and the cluster to a moment from the base backup and the log, timed and counted against the live database, and leaves its record for the monitor, which says when a month has gone by without one (`DRILL_MAX_DAYS`, QA AR-08) | `backup/` |
| A5 | Alerts from outside the app (`monitor/monitor.mjs`): each web instance against the number the stack runs, stuck background work, the sign-in, server errors over 2% of the front end's requests in five minutes, last night's backup, its copy off the host, the last restore drill. Posted to `ALERT_WEBHOOK` when a check goes wrong, hourly while it stays wrong, and when it is right again; nothing in the first three minutes after a start. Every service logs JSON lines, rotated (20 MB × 10) | `monitor/`, `compose.yaml` |
| A6 | Reading is Sila's rules over a PDF's text and the OCR's, inside the app; the model reader stays off. The OCR (since 4 November 2026) is Tesseract's Russian and English models in the app (`server/src/reader/engine.ts`; its Arabic model until 25 November 2026), on every page with no text of its own: each word from the model of its script, a word both scripts print alike in its line's script, checked against the PDF's own text where it has some; what they read alike is sure, the rest is left or marked for the sender, and Cyrillic read from a scan is always marked. A scan's page is turned upright where it was fed in sideways or upside down (Tesseract's orientation model), made level, its columns set upright where a photo leans them, cleaned of specks where it has them, and its table's rules taken out; a page lit unevenly (a photo) is read with a threshold by area; every page of a multi-page TIFF is read. A code the two models read differently takes each letter from the model of its script ("АБ10", "CN"), and an EAEU registration number or a Russian plate is read in the script its format sets (measured on Russian documents, 25 November 2026: `infra/ocr/README.md`). The earlier service (`infra/ocr`, PaddleOCR and Tesseract) is the alternative where `READER_OCR_URL` is set | `server/src/reader/engine.ts`, `Dockerfile`, section 16 |
| A7 | The sign-in data kept before Keycloak is gone from Sila's database (migration 0031) | `server/drizzle` |
| A9 | A change sends each screen the files it touched and what its lists gained; the screen fetches those alone and merges them (section 5) | `merge.ts`, `http/refresh.ts` |
| A10 | The tariff loads after the first screen, in the background: on a phone over 4G it costs the first screen 0.3 s of 6.5, so it stays whole | `phone.cjs` |
| A11 | Documents stay in the database until a night's backup takes 30 minutes (`BACKUP_MAX_MINUTES`; the monitor alerts): about 10 GB of documents at the rehearsal's rate (18 s for 100 MB). Then they move to object storage, behind `blobs.storage` | `monitor.mjs` |
| A12 | The daily reminders a page of 200 open files at a time, each page its own command and reminding its own files only | `ops/round.ts` |

Rehearsed results (four cores): both web instances, the worker, Keycloak, OCR and ClamAV healthy behind HTTPS; a browser
signs in through Keycloak's public host and back (secure, HTTP-only, same-site session); 7,110 requests with a web
instance killed for 15 seconds, all answered; six e-mails with the worker killed while sending, each delivered once (the
one in flight is never sent again); a session held through a Keycloak restart, and a sign-in during it shown a page
that retries; the export and the point-in-time recovery restored with matching counts, recovery stopping before the
first transaction after the moment asked; the from-empty live suite through the stack, 43 of 43.

Measured (25 October):

- **Uploads.** A PDF carrying the standard antivirus test file refused; with the antivirus stopped, every upload refused
  until it is back. 64 test documents of 19 kinds scanned (150-200 dpi, grey, turned up to 1.5°, specked, JPEG) and
  read through the OCR: 94.6% of their 460 fields as their digital originals read (84.1% before the page was levelled
  and the rules read OCR boxes as cells); a field the OCR misreads ("ElA" for "EIA") is marked for the sender to check.
- **Reading, two engines (26 October).** The OCR cross-checks PaddleOCR with Tesseract (`infra/ocr/README.md`): English
  scans 95.6% right with 1 field wrong and filled as sure (7 before), photos 98.0% with 2 (11 before); 28 Arabic and
  bilingual documents 93.3% right from the PDF, 76.0% scanned and 81.7% photographed, none wrong as sure (with the
  Arabic model; the Russian one, since 25 November, is still to be measured the same way).
- **Scale (A9).** A brokerage of 500 open files and 50 people (`npm run scale`, `npm run load`), one web instance: a
  person's whole slice 8 MB, 181 KB compressed, built in 0.19-0.4 s; 50 people reading whole slices at once, 16 reads
  a second, 3.6 s each (5.7 and 12.7 s before the slice was kept for the desk); the same 50 reading a changed file with
  what their lists gained, 209 a second, 0.24 s each (0.33 s for 95 in 100) under that load; a change of no file, their
  lists alone, 256 a second. A command on one file
  31 ms; a message to a client not on a file, which loads every file shared with it (249), 0.3 s. The day's reminders
  over 378 open files, 2 pages, 1.8 s.
- **A phone over 4G (A10)**, Lighthouse's mobile profile (150 ms, 1.6 Mbps, the processor slowed four times): the first
  screen 6.5 s on a first visit (1.9 MB, of it the tariff 794 KB, loaded by 11.9 s), 1.6 s on a return visit; without
  the tariff the first screen comes 0.3 s sooner. The first visit's time is the app's own code over the network.
- **Backups (A11).** A database of 120 MB (100 MB of documents): the nightly backup 18 s, each restore 4 s, the counts
  matching. Staging's files carry 4.4 MB of documents each on average (13.9 MB at most).
