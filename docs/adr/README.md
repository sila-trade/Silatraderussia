# Architecture decisions

One file per decision: the context, the decision, and what it costs. A decision is replaced by a new record, never
edited away.

| # | Decision | Status |
|---|---|---|
| [0001](0001-shared-rules-core.md) | The rules run unchanged in the browser and on the server | Accepted |
| [0002](0002-postgres-aggregates.md) | PostgreSQL with file aggregates in JSONB, indexed columns and optimistic versions | Accepted |
| [0003](0003-commands-through-the-core.md) | Every change is a command run through the shared actions on a loaded slice | Accepted |
| [0004](0004-in-app-accounts.md) | Accounts, sessions and MFA in the app server (not Keycloak) | Replaced by 0015 |
| [0005](0005-same-origin-app-server.md) | One app server serves the API and the live web build from one origin | Accepted |
| [0006](0006-neon-for-staging.md) | Neon for development and staging; real data only in Russia | Accepted |
| [0007](0007-uploads-and-structured-entry.md) | Uploads hashed on the server; fields by structured entry until a reader clears the bar | Accepted |
| [0008](0008-repository-layout.md) | `web/` and `server/` as separate npm packages; the core stays in `web/src/lib/sila` behind an import boundary | Accepted |
| [0009](0009-evidence-ledger-and-anchoring.md) | An evidence ledger in PostgreSQL, batched into Merkle trees, with only roots anchored on a public chain | Accepted; per-document tokens superseded by 0022 |
| [0010](0010-ebl-interop-dcsa-pint.md) | eBLs move between platforms over DCSA PINT 3.0, checked against DCSA's own schemas | Accepted |
| [0011](0011-signatures.md) | Consequential acts are signed by the person who takes them, and the signature goes with the act | Accepted |
| [0012](0012-reader.md) | The reader is measured on every document before it fills a form, and the sender confirms every field | Accepted |
| [0013](0013-reference-data-and-screening.md) | Public reference data is fetched from its publisher, kept, and used only by fixed rules | Accepted |
| [0014](0014-release-on-consent.md) | Documents reach the importer first; the importer releases them to the parties it tags | Accepted |
| [0015](0015-keycloak.md) | Sign-in through Keycloak; Sila keeps the companies, the people and the seats | Accepted |
| [0016](0016-regulation-watcher.md) | A regulation watcher reads the government sources Sila's rules rest on; a reviewer decides what a change means | Accepted |
| [0017](0017-sandbox.md) | A sandbox: Sila's admins open any party's seat, and read the mail Sila sent | Superseded: the simulation was removed |
| [0018](0018-procedure-and-refusals.md) | The procedure is one model in the rules core: it refuses what isn't the user's to do, and flags the rest | Accepted |
| [0019](0019-reference-data-and-the-daily-round.md) | A file is built from Sila's reference data (the tariff's lines, UN/LOCODE's places), and Sila's daily round keeps it moving | Accepted |
| [0020](0020-pdfs-sila-makes.md) | The PDFs Sila makes are made on the server from the documents' own files, kept once with their fingerprint, and verifiable | Accepted |
| [0021](0021-party-due-diligence.md) | Due diligence on every party, by one method | Accepted |
| [0022](0022-deliveries-and-titles-on-chain.md) | Every delivery of a document, and every eBL's title, on a public chain as CargoX records them | Accepted |
| [0023](0023-scans-autofill.md) | Scans are read by Sila's OCR, and a form is filled only when the sender presses Autofill | Accepted |
| [0024](0024-stop-at-the-declaration.md) | Sila's part of a file ends when the authorised signatory approves the declaration | Accepted |
| [0025](0025-regulatory-corpus.md) | Sila holds the law it applies, article by article, and every rule cites the articles it rests on | Accepted |
| [0026](0026-ebl-parties.md) | Every party to an eBL is a verified company with a role in law, and title moves only along the path the bill and the payment set | Accepted |
| [0027](0027-api-keys.md) | A person's own systems use Sila through API keys that act as that person in one seat, and never sign | Accepted |
| [0028](0028-optional-records-after-filing.md) | After the filing, customs or the broker may record the examination and the release as the customs system shows them, by choice; the decision stays customs' | Accepted |
| [0029](0029-rules-from-law-every-post.md) | The document rules are the law's, written and checked by Sila, the same at every post; a post sets only its own way of working (its notice) | Accepted |
