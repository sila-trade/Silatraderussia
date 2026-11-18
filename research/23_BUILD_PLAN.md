# 23 · Build plan: from the shell to a working product

Written 4 October 2026. This is my execution plan for turning Sila into a working product: every function in 22 running on a server, real documents, reading, checks, signatures, the evidence ledger and its smart contracts, title and trade finance, documentation, and production in Kuwait.

It was drafted, then put through five rounds of critique (completeness, law and government grade, executability, principles and scope, consistency). §14 records what each round found and what it changed. Where this plan and 04 differ, this plan is current; 03 (architecture) and 21 (AI scope) stand and are not reopened here.

---

## 1. What "done" means

| Layer | Done when |
|---|---|
| **Functions** | Every action in 22 §4 runs on the server, checked by `policy.ts`, and the 40-test end-to-end suite passes against the live server, not just the in-browser demo |
| **Documents** | Real uploads are stored in Kuwait, fingerprinted with SHA-256, versioned and shown as the file itself. The documents Sila produces are rendered on the server and sealed |
| **Reading** | Fields come from structured entry, documents created in Sila, or Autofill, which is on for every document type from the first document. The sender checks every field; only the sender confirms an uncertain field |
| **Checks** | Every rule runs on the server and stores its result with the document versions it read. Server and browser give identical results on every seed file |
| **Evidence** | Every event is hash-chained, batched, time-stamped and anchored on a public chain by an audited contract. Anyone can check a document with the open-source verifier, without trusting Sila |
| **Title** | eBLs live in an authoritative registry, interoperate through DCSA PINT, and can move to TradeTrust contracts on corridors that use them |
| **Production** | Hosted in Kuwait with a security baseline, a passed penetration test, backups, a rehearsed disaster recovery, observability and runbooks |
| **Docs** | API reference, help centre in Arabic and English for every role, operator runbooks, architecture records, contract documentation, and legal drafts ready for counsel |

## 2. Ground rules (settled; not reopened by this plan)

1. **Registry first, chain for evidence** (03 §2). The authoritative records live in PostgreSQL. The chain holds Merkle roots, never documents or personal data. Per-document tokens are rejected, except the TradeTrust title adapter on corridors that ask for it (§8).
2. **AI only reads uploads into fields** (21). Every check, signal and suggestion stays a fixed rule. "AI analysis" in this plan means reading; anything more needs its own decision first (21 §5).
3. **Decisions stay with their owners.** Customs, the agencies, banks and carriers decide in their own systems; Sila records each decision with that body's reference. Simulators never pretend otherwise.
4. **No real customer data outside Kuwait.** Until production hosting in Kuwait passes gate G1, staging runs on synthetic data only.
5. **The demo survives.** The in-browser demo stays deployable throughout, behind `mode=demo`, as the sales tool.
6. **Every action checks who acts**, on the server, from one table (`policy.ts`, 22 §4).
7. **The screen rules in CLAUDE.md apply to every new screen**, including structure over a swarm of facts.

## 3. How I execute

**The slice loop.** Each step is built as a vertical slice in this order:
1. Spec delta: what changes against 22.
2. Schema and migration.
3. Policy row.
4. Command handler.
5. Rules.
6. API endpoint with OpenAPI.
7. Screen wiring in live mode.
8. Tests: unit, API and end-to-end.
9. Docs: API, help, ADR if a decision was made.
10. Status update.
11. Commit, then deploy to staging.

**A step is done** when its "done when" is met, the full test suite is green, lint and type checks pass, the traceability table (§12) is updated, and `docs/build/STATUS.md` records it.

**Resuming.** `docs/build/STATUS.md` is the single resume point across sessions: the current step, what's finished, what's blocked and on whom, and the next action.

**I stop and ask before:**
- spending money;
- contacting anyone outside;
- writing legal text as final;
- using production keys;
- deploying a contract to a mainnet;
- deleting data;
- changing what the public site claims;
- any design decision the CLAUDE.md rules don't settle.

**Gates** (nothing passes a gate without its condition):

| Gate | Opens when | Holds back |
|---|---|---|
| **G1 real data** | Kuwait hosting live (12.1), security baseline (12.2), penetration test passed, DPIA done | Any real customer document or personal data |
| **G2 reading real documents** | The reader runs in Kuwait, or NCSC approval plus customer consent covers where it runs (no per-type accuracy bar: the sender checks every field, 21 §4) | AI reading of real documents |
| **G3 signatures with legal weight** | PACI permission (8.4); seal certificate from a source counsel accepts (8.3) | Claims of protected signatures |
| **G4 mainnet contracts** | External audit passed, keys in HSM, multisig admin | Any mainnet deployment |
| **G5 negotiable eBLs** | Rulebook signed off by counsel, P&I path started (9.6) | Title-carrying eBLs for real trade |

**Re-planning.** After each milestone I compare this plan with what was learned, update it, and record the change in §14.

## 4. Decisions

### 4.1 Taken as defaults (I proceed on these unless you say otherwise)

| Area | Default | Why |
|---|---|---|
| Server language | TypeScript on Node 22 | The rules are about 5,700 lines of TypeScript today. One copy runs in the browser and on the server, so they can't disagree (22 §9.2) |
| API | Fastify with Zod schemas, OpenAPI generated, idempotency keys on every write | Fast, typed, standard |
| Database | PostgreSQL 16 with row-level security by organisation; Drizzle for schema and migrations | Proven; RLS gives tenancy isolation in depth |
| Jobs | pg-boss (queues in Postgres) with a transactional outbox | One less system; exactly-once handoff from commands. Temporal reconsidered at L2 customs workflows |
| Identity | Keycloak (OIDC) for sign-in, passkeys and MFA; organisations, people and roles stay in Sila's database | Mature, self-hostable in Kuwait, can broker PACI later; avoids home-made authentication |
| Storage | S3-compatible object storage, one data key per document wrapped by KMS/HSM (MinIO in development) | 03 §7 |
| Search | PostgreSQL full-text and trigram indexes | OpenSearch only if measured need |
| PDFs | Server-side Chromium rendering of the same print views, fonts pinned, then PAdES seal | Deterministic, Arabic shaping correct, one design |
| Hashing | SHA-256 of the file's bytes; RFC 8785 canonical JSON for events; SHA-256 Merkle trees with domain separation | 03 §4–5 |
| Contracts | Solidity, OpenZeppelin, Foundry (tests, fuzzing, invariants), Slither; immutable contracts; Safe multisig for admin roles | Minimal audited surface |
| Reader | Cascade: structured entry and documents created in Sila first; then a reader per document type (Claude `claude-opus-5-5` or an in-country open-weight model), chosen by measurement | 21; Claude's inference geography is "us" or "global" only, so real documents need an in-country reader or an approval (§9) |
| Demo | Kept, behind `mode=demo` | Ground rule 5 |
| Repository | pnpm workspace at the root: `web/` stays where it is (Render builds it); new `packages/` and `services/` | No disruption to the live site |

### 4.2 Needed from you

| Decision | Options | My default | Blocks |
|---|---|---|---|
| Hosting provider in Kuwait | A CITRA-licensed cloud (03 §9: Ooredoo, LEAN, Huawei Cloud confirmed) or an on-premises hyperscaler extension | Shortlist and compare in 12.1 | G1, pilot |
| Sign-in | PACI Mobile ID for people in Kuwait; e-mail, passkey and second factor for suppliers abroad | As stated | 8.4 only |
| Public chain for anchoring | An Ethereum L2 (Base, Arbitrum, Optimism), Polygon PoS, or XDC (TradeTrust's common trade chain) | An Ethereum L2 for anchors; TradeTrust's chain per corridor | 7.5 testnet choice, G4 |
| Second anchor | Bitcoin via OpenTimestamps (free, independent) or none | Yes | 7.6 |
| AI reader in production | In-country open-weight model, Claude with NCSC approval, or both by document type | Both, chosen per type by measurement | G2 |
| E-mail sender | A provider that sends from Sila's domain with delivery records | Choose at 1.7 | Staging e-mail |
| Sanctions and registry data | A commercial screening provider; OpenSanctions as the open baseline | OpenSanctions in staging | Production screening |
| Ending a broker's appointment | Files stay with the broker, or undeclared files return to the importer | Undeclared files return, with notice to both | 2.2 |
| Pricing | 09 §3 price list or another | None; billing waits | 11.2 |

## 5. What I need from you, and when

| What | For | Needed by | Until then |
|---|---|---|---|
| Anthropic API key (development workspace) | Reader evaluation on synthetic documents (3.5) | Phase 3 | Manual entry and the in-country reader only |
| Funded testnet wallet, or permission to use a faucet | Testnet anchoring (7.5) | Phase 7 | Local chain only |
| A staging host (Render is fine) and a domain | Staging with synthetic data | Phase 1 | Local only |
| Design-partner sample documents, consented | Reader evaluation on real layouts | Phase 3 | Synthetic corpus |
| Hosting contract in Kuwait | G1 | Phase 12 | Staging only |
| PACI permission and SDK | Mobile ID sign-in and signatures (8.4) | Phase 8 | Passkeys; simulator |
| Counsel | Terms, privacy, rulebook, seal certificate source, signature evidence | Phases 8, 9, 12 | Drafts marked draft |
| Contract auditor | G4 | Before mainnet | Testnet only |
| Penetration-test firm | G1 | Phase 12 | Internal security tests |
| KGAC pilot letter; GCS conversation | L1 and L2 (6.3) | Phase 6 | Simulator, off by default |
| Payment provider merchant account | Billing (11.2) | Phase 11 | No billing |
| Screening provider contract | Production screening | Phase 10 | OpenSanctions |

## 6. Architecture

**Components**:

| Component | What it is |
|---|---|
| `web/` | The Next.js app: demo and live modes |
| `services/api` | Commands and queries, authentication, policy, SSE for live updates |
| `services/worker` | Upload pipeline, rule runs, e-mail, PDFs, reading, anchoring, monitoring, tariff import |
| `packages/rules` | The rules, policy and types, shared by browser and server |
| `packages/db` | Schema, migrations and fixtures |
| `packages/ledger` | Canonical JSON, hash chains, Merkle trees, proofs |
| `packages/reader` | Reader interface, readers and the evaluation harness |
| `packages/contracts` | Solidity, Foundry tests, deploy scripts |
| `packages/verifier` | Open-source command-line tool and library that checks proofs |
| `infra/` | IaC, local stack, runbooks |

**A command, end to end**:
1. Request with an idempotency key.
2. Authenticate, then load the actor's person and organisation.
3. `policy.ts` check.
4. Load the file aggregate with a version check.
5. Apply.
6. Append events to the file's hash chain and an audit row.
7. Outbox rows: notices, e-mails, rule runs, webhooks, anchoring.
8. Commit.
9. Workers act on the outbox; SSE pushes changes to open screens.

**Environments**:

| Environment | Where | Data |
|---|---|---|
| Local | This container: Postgres from `initdb`, Redis, MinIO, anvil, Keycloak on Java 21, Chromium | Fixtures |
| CI | GitHub Actions | Fixtures |
| Staging | Render or similar | Synthetic only |
| Production | Kuwait, two sites | Real, after G1 |

## 7. The plan

### 7.1 Milestones

| Milestone | Phases | What it proves |
|---|---|---|
| **M1 Live core** | 0–2 | Real accounts, organisations, files, uploads, requests and e-mails, through the API, on staging |
| **M2 Parity** | 3–6 | Every function in 22 runs on the server; the whole end-to-end suite passes in live mode |
| **M3 Evidence** | 7–8 | Events anchored on a testnet; signed commands; verification without trusting Sila |
| **M4 Pilot-ready** | 12 (+13 drafts) | Production in Kuwait; G1 open; design partners can run real imports |
| **M5 Title and finance** | 9 | DCSA and PINT, TradeTrust adapter, bank presentation |
| **M6 Complete** | 10, 11, 13, 14 | Monitoring, exports, billing, public API, documentation finished, launch |

The order is M1 → M2 → M3 → M4 → M5 → M6. Phase 13 (documentation) runs alongside every phase. M4 doesn't wait for M5: the pilot runs on sea waybills and paper bills while title comes later.

### 7.2 Phases and steps

Size: **S** small, **M** medium, **L** large, relative to each other.

#### Phase 0 · Groundwork

| ID | Step | Done when | Size |
|---|---|---|---|
| 0.1 | `docs/build/STATUS.md`, `docs/adr/`, a CLAUDE.md pointer to this plan | The status file shows the current step | S |
| 0.2 | pnpm workspace; `packages/` and `services/` scaffolding; `web/` untouched | `pnpm -r build` passes; the Render deploy is unchanged | S |
| 0.3 | CI on GitHub Actions: lint, type checks, unit tests, the end-to-end suite in demo mode, build | A pull request runs everything and blocks on failure | M |
| 0.4 | Move the rules out of `web/src/lib/sila` into `packages/rules` (engine, agency, signals, valuation, tariff, bank, policy, roles, kyb, guide, types, catalog, library, process, wco) | The demo imports the package; the end-to-end suite stays green | M |
| 0.5 | **RuleContext**: rules stop reading the whole world. They ask an interface for cross-file facts (an invoice number on another file, a reused inspection report, post statistics, refusals, measures, the tariff). The browser implements it from the demo state | No rule touches a global state; the suite stays green | L |
| 0.6 | Golden rule tests: every seed file through every rule, results snapshotted | The snapshot test runs in CI | M |
| 0.7 | Typed commands and events: every `store.ts` action becomes a command type, and every history line, notice and audit entry becomes an event type with its values, rendered in the reader's language (22 §7) | The demo renders from templates; no stored finished sentences | L |
| 0.8 | One-command local stack: Postgres, Redis, MinIO, anvil, Keycloak, mail catcher | `pnpm dev:stack` brings everything up here | M |

#### Phase 1 · Platform core

| ID | Step | Done when | Size |
|---|---|---|---|
| 1.1 | API service: Fastify, Zod, OpenAPI, error model, idempotency, request IDs, structured logs, OpenTelemetry | Health and OpenAPI endpoints serve; contract test passes | M |
| 1.2 | Schema v1 for every object in 22 §3, with RLS by organisation, append-only triggers on history and audit, Kuwait time handled on the server | Migrations apply clean; an RLS test shows one organisation can't read another's rows | L |
| 1.3 | Fixtures from `seed.ts` (development and staging only) | The staging database matches the demo's scenario | M |
| 1.4 | Identity: Keycloak realm; OIDC login; passkeys and TOTP; sessions; user → person → organisation; admin and licensed switches | Sign-in, MFA and logout work end to end; tokens are validated on every request | L |
| 1.5 | Policy on the server: every command handler calls `policy.ts` | One API test per row of 22 §4, allowed and refused | M |
| 1.6 | Command bus: transaction, optimistic versions, per-file hash-chained events, audit, outbox | A concurrent-write test shows one wins and one retries; the chain verifies | L |
| 1.7 | Notifications: in-app notices pushed over SSE; e-mail adapter with delivery records; Arabic and English templates | A notice arrives live; an e-mail lands in the catcher with its record | M |
| 1.8 | Request links: hashed tokens, expiry, scope to one file and party; finishing sign-up bound to the link's token (22 §8) | A link outside its scope, or expired, is refused; a test covers sign-up binding | M |
| 1.9 | Live mode in `web/`: sign-in screens, session, an API client exposing the same action names as `store.ts`, data from queries | Switching the flag moves a workspace from demo to live without screen changes | L |

#### Phase 2 · Files and documents

| ID | Step | Done when | Size |
|---|---|---|---|
| 2.1 | Organisations: register; Sila's verification queue; company papers with versions; a changed bank account or signer holds its check; suspend and reinstate enforced on every request (22 §8) | The 22 §4 "Accounts and companies" tests pass in live mode | L |
| 2.2 | Appointments: appoint, consent to sharing, end (with your decision on undeclared files), invite a client | The appointment tests pass | M |
| 2.3 | Shipment files: open with the checklist from the post's approved, versioned rules; correct details; cancel; dates; share and stop sharing | A file opened live has the same checklist as the demo | L |
| 2.4 | Uploads: presigned upload, size and type checks, antivirus, SHA-256, per-document data key, object storage, page images, text layer, versions, watermarked download. The viewer shows the actual file | A PDF uploaded live opens as itself; its fingerprint verifies; an EICAR test file is refused | L |
| 2.5 | File actions: submit, send back, correct, add from the library, remind, message, invite a supplier, name the shipping line, track an agency approval, confirm the codes | "The file" tests in 22 §4 pass live | L |
| 2.6 | History and audit screens read the hash-chained events; a chain check runs nightly | A tampered row is detected by the nightly check | M |
| 2.7 | Live wiring: trade and broker workspaces and every request-link page | **M1**: a file goes from opening to every document in, live on staging, with real uploads, links and e-mails | L |

#### Phase 3 · Reading documents

| ID | Step | Done when | Size |
|---|---|---|---|
| 3.1 | **Structured entry**: for each document type, a form with the fields a reader would produce. Always available, and the fallback for everything below | The pilot can run with no reader at all | M |
| 3.2 | **Documents created in Sila**: the exporter drafts the invoice, packing list or certificate of origin as data; Sila renders and seals the PDF (a missing function in 17) | A created invoice needs no reading and passes every check | L |
| 3.3 | Reader pipeline: page images; text layer with word boxes (pdf.js) or OCR for scans; extraction returning value, page and quoted evidence per field; evidence located to a box; format validators; confidence | Fields show with a highlight on the page | L |
| 3.4 | Evaluation: a labelled corpus (synthetic documents rendered from the seed with realistic flaws; consented partner samples; Arabic and English; digital and scanned). Per-field precision and coverage per type, to keep the reader good (21 §4) | One command scores a reader and writes a report | L |
| 3.5 | Claude reader: `claude-opus-5-5`, structured outputs, prompt caching on the fixed instructions, server-side refusal fallback. Synthetic or consented data only until G2 | Scored on the corpus; cost per document measured | M |
| 3.6 | In-country reader: open-weight OCR and vision model served behind the same interface; candidates chosen by the evaluation; GPU sizing for Kuwait hosting | Scored on the corpus against the Claude reader | L |
| 3.7 | Calibrated confidence: evidence found verbatim, validators passed, two independent reads agreeing; thresholds per field from the evaluation. Uncertain fields go to the sender only; Sila's admin sees performance, never a value to change | Precision on auto-accepted fields meets the bar | M |
| 3.8 | Switch reading on per document type and per reader location once it clears the bar; log every reading with the fingerprint and reader version; never train on documents | A type below the bar falls back to entry automatically | S |

#### Phase 4 · Checks on the server

| ID | Step | Done when | Size |
|---|---|---|---|
| 4.1 | Rule runs as jobs on document and file events; results stored with the versions read; reruns are idempotent | Changing a document reruns exactly the affected checks | M |
| 4.2 | Tariff service: versioned import of Kuwait's tariff with source and date; a diff report on each import; each check pins the version it used | A tariff change shows which open files it affects | M |
| 4.3 | Valuation data: UN Comtrade benchmark pipeline and per-post statistics, each with its source date | Benchmarks reproduce the demo's figures on the seed | M |
| 4.4 | Customs signals, duty at stake, origin, the export declaration and the agency rules (PAFN and PAI) on the server | Server results equal browser results | M |
| 4.5 | Golden parity in CI: every seed file through both RuleContext implementations, results diffed | Zero differences, enforced in CI | S |

#### Phase 5 · The broker's desk and documents Sila produces

| ID | Step | Done when | Size |
|---|---|---|---|
| 5.1 | Declaration steps as a one-way state machine; duty; port steps in order; release waits for duty | The declaration tests pass live | M |
| 5.2 | PDF service: deterministic server rendering of the filing package, declaration sheet, bank set, bill of lading and check report, with **real QR codes** to the verify page | The same input gives byte-identical PDFs | L |
| 5.3 | WCO dataset on the server, schema versioned | The download matches the demo's on the seed | S |
| 5.4 | Bank: the bank's link; examine, discrepancies, waiver, release; bank sets on the server | The bank and bank-set tests pass live | M |
| 5.5 | Live wiring of the broker's desk, declaration sheet, package and bank screens | Those tests pass in live mode | M |

#### Phase 6 · Customs and agencies

| ID | Step | Done when | Size |
|---|---|---|---|
| 6.1 | Customs: posts, officers, heads; sharing; the access log the trader sees; review; questions; assignment; post settings signed by the head; shift e-mail; monthly integrity brief; look-up by any number; **scan-to-verify with the phone camera** | The customs tests pass live; a printed QR scans to the right document | L |
| 6.2 | Agencies: files by the tariff's agencies; checks; plan; warehouse decision; outcome; measures; the supplier's record | The agency tests pass live | M |
| 6.3 | KGAC adapter with a simulator behind it (17 §4): the WCO dataset out, references, declaration numbers, duty, the customs check and release back. Off by default per post; recorded as coming from KGAC with its reference | The simulator drives a file end to end; with the switch off nothing changes | L |
| 6.4 | Live wiring of the customs and agency workspaces | **M2**: the whole end-to-end suite passes in live mode | M |

#### Phase 7 · Evidence and smart contracts

| ID | Step | Done when | Size |
|---|---|---|---|
| 7.1 | Batch builder: every N minutes, a SHA-256 Merkle tree over new events and document fingerprints; inclusion proofs stored | Any event yields a proof that verifies offline | M |
| 7.2 | RFC 3161 time-stamps on each batch root from two independent authorities | Each batch carries two valid tokens | M |
| 7.3 | **SilaAnchor contract** (§8.1), with Foundry unit, fuzz and invariant tests, Slither clean and a gas report | 100% branch coverage; no Slither findings above informational | M |
| 7.4 | Signer and relayer: `KeySigner` interface (development key, PKCS#11 HSM, cloud KMS with secp256k1); nonce management, retries, gas caps, low-balance alerts | Anchoring survives restarts and RPC failures in tests | M |
| 7.5 | Deployment pipeline: anvil in CI → testnet on staging → mainnet after G4; addresses recorded in the ledger and published | Staging anchors a batch on the testnet every N minutes | M |
| 7.6 | Second anchor through OpenTimestamps (if you agree) | Batches carry a Bitcoin attestation once confirmed | S |
| 7.7 | Verify page v2: document → fingerprint → event → batch → root on chain and time-stamps, explained plainly; the proof bundle downloadable | Verifying a document shows its anchor and time | M |
| 7.8 | Open-source verifier, as a command-line tool and a library: checks a proof bundle against a public RPC and the TSA certificates, without Sila | Verifies the staging bundles from a clean machine | M |
| 7.9 | External audit of SilaAnchor; fixes; report published | G4 open | M |

#### Phase 8 · Signatures

| ID | Step | Done when | Size |
|---|---|---|---|
| 8.1 | Every signed act is a canonical command signed with the person's passkey (WebAuthn). The sign drawer shows exactly the fields signed; the signature is stored with the event | Changing any signed field breaks verification | L |
| 8.2 | Maker and checker per document type and company (the declaration already works this way) | Configurable; tests for both paths | M |
| 8.3 | Organisation seal: PAdES on every PDF Sila produces, with the certificate in the HSM (self-signed in development; source per counsel for production) | PDFs validate in a standard reader | M |
| 8.4 | PACI Mobile ID: a simulator now, the real integration after permission (sign-in and remote signing, PACI's response kept as evidence, its root pinned) | The simulator path passes; the real path waits for G3 | L |
| 8.5 | Key lifecycle: enrol, approve, revoke, dual-control recovery, each a signed event | **M3**: the recovery drill passes in tests | M |

#### Phase 9 · Title, eBL and trade finance

| ID | Step | Done when | Size |
|---|---|---|---|
| 9.1 | Title registry hardened: serialised commands, one holder at a time, versions, and a **control location** (Sila, TradeTrust or a PINT peer) so control is in exactly one place | A double-spend test fails as it should | M |
| 9.2 | Bill of lading editor and issuance on the server; amendments; switch to paper; surrender leading to the delivery order; the electronic delivery order as its own document type | The eBL tests pass live | L |
| 9.3 | DCSA eBL 3.0 issuance and surrender APIs for carriers, signed with JWS | Passes DCSA's published schemas and conformance tests | L |
| 9.4 | DCSA PINT 3.0 sending and receiving, with Control Tracking Registry registration | A transfer to and from a test peer completes | L |
| 9.5 | **TradeTrust adapter** (§8.2): the official TradeTrust token registry and title escrow contracts, pinned and deployed on the corridor's chain; mint, transfer, return and shred mirrored with the registry; a per-corridor switch | On testnet, an eBL leaves Sila to TradeTrust and comes back with control in one place throughout | L |
| 9.6 | Rulebook technical annex and evidence pack for counsel and P&I; the eBL terms accepted once per company | Drafts ready, marked draft until G5 | M |
| 9.7 | Electronic presentation to banks under eUCP where the credit allows, using bank sets; bank portal first, SWIFT or ISO 20022 later | **M5**: a bank examines an electronic presentation end to end in staging | M |

#### Phase 10 · Verification and monitoring

| ID | Step | Done when | Size |
|---|---|---|---|
| 10.1 | KYB evidence: the MOCI smart-licence barcode check, commercial registration extract, KCCI signatory evidence, ownership declaration | Verification decisions cite their evidence | M |
| 10.2 | Sanctions screening through a provider adapter: OpenSanctions in staging, a commercial provider in production; Kuwaiti parties and denied-party lists added (17 §5.2); daily runs; alerts | A listed name raises an alert within one run | M |
| 10.3 | Registry watch adapters by country; a change holds the matching check | A simulated registry change holds the check | M |
| 10.4 | Back office: verification queue with evidence, alerts workflow, rules editor with versions and post-head approvals, audit search | The admin tests pass live | M |

#### Phase 11 · Functions still missing

| ID | Step | Done when | Size |
|---|---|---|---|
| 11.1 | Exports from Kuwait: research note first (procedure, documents, export declaration, re-export, transit), then rules and export files | An export file runs end to end | L |
| 11.2 | Pricing and billing after your pricing decision: plans, a double-entry usage ledger, invoices, payments through a Central Bank-registered provider (KNET) | A paid plan is bought and invoiced in staging | L |
| 11.3 | Public API v1: OAuth client credentials, signed and retried webhooks, sandbox, generated SDKs, consent for third-party apps | An external client opens a file and receives webhooks | L |
| 11.4 | Corridor plug-ins: Saudi ZATCA (research first) and a CargoWise eAdaptor connector | One corridor plug-in passes against its simulator | L |
| 11.5 | Accessibility (WCAG 2.2 AA) and an Arabic quality pass over every live screen | An automated accessibility scan is clean, plus a manual pass | M |

#### Phase 12 · Production readiness

| ID | Step | Done when | Size |
|---|---|---|---|
| 12.1 | Hosting in Kuwait: provider chosen against its CITRA licence; IaC; two sites; managed Postgres with point-in-time recovery; object storage; HSM | Production stands up from code alone | L |
| 12.2 | Security programme: a threat model per module, OWASP ASVS level 2 checklist in CI, static and dependency scanning, SBOM, secrets in Vault, WAF, rate limits, CSP; external penetration test and fixes | The test report has no open high findings | L |
| 12.3 | Compliance: NCSC data classification and baseline controls, DPIA, a retention schedule with crypto-shredding, ISO 27001 management-system documents, privacy notice and terms (counsel) | The gap list is closed or accepted | L |
| 12.4 | Observability: logs, metrics, traces, alerts, a status page, on-call runbooks | A simulated outage pages and is diagnosed from dashboards | M |
| 12.5 | Resilience: immutable backups with restore drills; a disaster-recovery rehearsal (RPO ≤ 5 min, RTO ≤ 1 h); load tests (10 operations/s sustained, 100 in bursts, p95 under 300 ms) | Drill and load reports meet the targets | M |
| 12.6 | Release process: migrations without downtime, feature flags, rollback | **M4**: G1 opens | M |

#### Phase 13 · Documentation (written alongside every phase; finished here)

| ID | Step | Done when | Size |
|---|---|---|---|
| 13.1 | API reference from OpenAPI, developer guide, webhook guide, sandbox | An outside developer completes the quick start | M |
| 13.2 | Help centre in Arabic and English for each seat: importer, exporter, forwarder, shipping line or agent, broker, licensed broker, customs officer, head of post, agency, bank, Sila staff | Every screen links to its help page | L |
| 13.3 | Operator runbooks: incidents, key ceremonies, anchoring, disaster recovery, verification review | Each drill was run from its runbook | M |
| 13.4 | ADRs; a data dictionary generated from the schema; a rules catalogue generated from the rules with their sources | Generated in CI, so never stale | M |
| 13.5 | Contract documentation (NatSpec), audit report, verifier guide | Published with the contracts | S |
| 13.6 | Legal drafts for counsel: terms, privacy, data-processing agreement, eBL rulebook annex, PACI and KGAC data annexes | Delivered to counsel, marked draft | M |

#### Phase 14 · Pilot and launch

| ID | Step | Done when | Size |
|---|---|---|---|
| 14.1 | Design partners (brokers and their importers) onboarded on production; structured entry or a cleared reader | Real imports run end to end | M |
| 14.2 | Customs L1 pilot at one post, if the pilot letter is signed | Officers work shared files in Sila | M |
| 14.3 | Feedback loop, fixes, launch criteria met | **M6**: launch | M |

## 8. Smart contracts and the evidence ledger

### 8.1 SilaAnchor (the evidence contract)

| | |
|---|---|
| **Holds** | Merkle roots of event batches, nothing else: no documents, no names, no personal data |
| **Interface** | OpenAttestation's DocumentStore functions (`issue`, `isIssued`, `revoke`, `isRevoked`), so TradeTrust-ecosystem verifiers can read it. Plus an event per batch carrying the batch number, the previous root, and the event range, so a skipped or reordered batch is visible |
| **Access** | OpenZeppelin `AccessControl`: an anchoring role held by an HSM-backed key; the admin role behind a Safe multisig |
| **Upgrades** | None. A new version is a new address, recorded in the ledger |
| **Tests** | Unit, fuzz (roots, ranges, roles) and invariants (a root once issued stays issued; only the anchoring role can issue); Slither; external audit before mainnet (G4) |
| **Cost** | One transaction per batch, whatever the number of documents |

### 8.2 The TradeTrust adapter (title on corridors that use it)

- **Contracts:** TradeTrust's official token registry (ERC-721) and title escrow, deployed unmodified from their published package at a pinned version. No home-made title contract to audit.
- **Control in one place:** the registry's control location field makes the chain authoritative for an eBL only while it is on TradeTrust. Moving it there or bringing it back is a recorded, signed event.
- **Keys:**
  - holders on Sila use custodial keys in the HSM, one per verified company;
  - a holder with its own wallet uses it.
- **Only where a corridor asks**, behind a per-corridor switch. Negotiable use waits for G5.

### 8.3 Why not more on chain

Superseded on 6 October 2026 by ADR 0022: each delivery and each eBL's title go on chain as CargoX records them, at
about a tenth of a cent each (research/24). The points below still hold for what the chain carries: no data, and the
register is the legal record.


These were decided in 03 §2 and are restated here so the plan doesn't drift:
- **Law:** Kuwait gives legal effect to electronic registers (DL 148/2025), not to tokens.
- **Residency:** the NCSC framework keeps data in Kuwait, and roots carry none.
- **Cost:** per-document gas against batches.
- **Accountability:** the operator holds the keys either way.

### 8.4 Verification without trusting Sila

A proof bundle contains:
- the file's hash;
- the event (canonical JSON);
- the Merkle path;
- the root;
- the transaction reference;
- the time-stamp tokens.

The open-source verifier checks all of it against a public RPC and the time-stamping authorities' certificates.

## 9. Reading documents (AI within 21)

| | |
|---|---|
| **Order of preference** | 1. The sender creates the document in Sila (data, no reading). 2. Structured entry. 3. A reader that cleared the bar for that type in that location |
| **What the reader returns** | Per field: value, page, the quoted text it read, a box located from the text layer or OCR, and a calibrated confidence |
| **What it never does** | Classify goods, judge compliance, score risk, write to people, or change a confirmed value (21 §2) |
| **Claude reader** | `claude-opus-5-5` with structured outputs, prompt caching and a server-side refusal fallback; Claude citations can't be combined with structured outputs, so the page and quote come back as fields. **Inference geography is "us" or "global" only**, so real documents need NCSC approval and the customer's consent (G2) |
| **In-country reader** | Open-weight OCR and vision model on GPUs in Kuwait, behind the same interface; chosen by the evaluation |
| **Accuracy** | Measured per type and field, from the labelled corpus and from fields senders corrected. A type that falls short is improved, not switched off: the sender checks every field. Everything read is logged with the fingerprint and reader version |
| **Cost and model choice** | Measured per document in 3.5. Moving to a cheaper model is your call, made on the measurements |

## 10. Documents and signatures

- **Uploads:** antivirus, SHA-256, one data key per document, storage in Kuwait, page images and text for viewing, watermarked downloads, 10-year retention with crypto-shredding where the law allows.
- **Documents Sila produces** (filing package, declaration sheet, bank set, bill of lading, check report, created invoices): rendered on the server from the same print views, byte-identical for the same input, PAdES-sealed, with a real QR code to the verify page.
- **Signatures:**
  - passkeys over canonical commands, showing exactly what is signed;
  - PACI Mobile ID for protected signatures once permitted;
  - Sila never issues certificates (Law 20/2014 Art. 24).

## 11. Testing

| Kind | What | Where |
|---|---|---|
| Rules | Golden snapshots of every seed file; parity between browser and server | CI |
| Policy | One allowed and one refused test per row of 22 §4 | CI |
| API | Integration tests against a real Postgres | CI |
| End to end | The existing 40 Playwright tests, in demo mode **and** live mode; the page crawl as every user | CI and staging |
| Contracts | Foundry unit, fuzz and invariant tests; Slither; gas snapshots | CI |
| Ledger | Proofs verify offline; tamper tests | CI |
| Reader | The evaluation corpus and accuracy bar | On demand and per release |
| Security | ASVS checklist, dependency scanning, DAST against staging, external penetration test | CI and Phase 12 |
| Load and recovery | Load at target rates; restore and disaster-recovery drills | Phase 12 |

## 12. Traceability: every function to its step

| Area (22 §4) | Actions | Built in |
|---|---|---|
| Accounts and companies | Register; finish sign-up from a link; add, change, remove a person; appoint a broker; sharing consent; end an appointment; invite a client; invite a supplier; renew a paper; change bank account or signer | 1.4, 1.8, 2.1, 2.2, 2.5 |
| The file | Open; submit; confirm or correct a read; add from the library; remind; send back; move dates; correct details or cancel; share or stop; track an agency approval; confirm the codes; message | 2.3, 2.5, 3.1–3.8, 4.1 |
| Bill of lading and eBL | Name the line; start, edit, send for check; approve or ask for changes; issue as eBL, sea waybill or paper; endorse; surrender; switch to paper; amend | 2.5, 9.1–9.5 |
| Declaration, duty and port | Prepare; approve and sign; record filing; record audit result; record release; port steps; WCO download | 5.1, 5.3, 8.1–8.2 |
| Bank | Documents complete; comply or discrepancies, accept waiver; waive; release; document set | 5.4, 9.7 |
| Customs | Open a shared file; mark reviewed; ask a question; assign; post settings and signed rules; shift e-mail | 6.1, 6.3 |
| Agencies | Open, check, plan; ask warehouse release; record the warehouse decision; record the outcome; add or lift a measure | 6.2 |
| Sila | Decide a verification; checks and alerts; suspend, reinstate, fix details; rules; uncertain reads and audit (read-only) | 2.1, 10.1–10.4, 3.7 |
| Missing in 17 | KGAC connection; Kuwaiti-party screening; exports; document creation; issuers' verification; pricing and billing | 6.3, 10.2, 11.1, 3.2, 10.1, 11.2 |
| Simulated in 22 §7 | Database; sign-in; uploads and reading; SHA-256 and anchoring; server IDs; e-mail; typed events; text with its language; server tariff; server clock; customs posts as configured units | 1.2–1.8, 2.4, 3.x, 4.2, 0.7, 7.x, 6.1 |

The status file keeps this table per action with its test name. A CI check fails if a command type exists with no API endpoint or no test.

## 13. Risks and how the plan handles them

| Risk | Handling |
|---|---|
| Outside parties are slow (PACI, KGAC, hosting, auditors) | Every integration has a simulator behind its adapter, so no code step waits on them; only the gates do |
| No GPU or in-country reader good enough | Structured entry and document creation carry the pilot. Reading is an accelerator, not a dependency |
| Server and browser rules drift apart | One package, golden snapshots, and parity enforced in CI |
| Scope grows into stage 3 or 4 (port community, single window) | Out of this plan except the adapters named; they need their own plan once a partner signs |
| A contract bug | Minimal immutable contract, official TradeTrust contracts unmodified, audit before mainnet, Merkle roots only |
| Key loss or compromise | HSM, multisig admin, dual-control recovery, rotation drills (8.5, 13.3) |
| One executor, many sessions | Slices small enough to finish in a session; the status file as resume point; CI as the safety net |
| Legal position on eBLs and signatures | G3 and G5. Technical work proceeds; claims wait for counsel |

## 14. Critique log

| Round | Lens | Found | Changed |
|---|---|---|---|
| 1 | Completeness and order | The draft built the server with no step for switching screens to it. Rules assumed the whole world in one browser. The functions 17 lists as missing weren't placed. The ledger came after the events it must chain. The demo had no future | Vertical slices with live wiring in each phase and a parity milestone (M2). RuleContext refactor (0.5) with golden parity (0.6, 4.5). Steps 3.2, 6.3, 10.2, 11.1 and 11.2. Hash-chained events moved into 1.6. Demo kept behind a mode (ground rule 5) |
| 2 | Law and government grade | Staging could have held real data abroad. Claude's inference geography has no in-region option. Sila may not issue certificates. Title tokens have no statutory footing in Kuwait. Legal text is counsel's | G1 (synthetic only until Kuwait hosting). Reader cascade with an in-country reader and G2. PAdES with a procured certificate and the PACI adapter (G3). Registry-first kept, TradeTrust as a per-corridor adapter (§8). Rulebook as a technical annex and drafts (9.6, 13.6) |
| 3 | Executability by me | One executor across sessions. Outside dependencies could stall code. This container has no Docker daemon. Home-made authentication is a risk | `docs/build/STATUS.md` as resume point. Simulators behind every adapter. Native local stack (Postgres from `initdb`, Redis, Java for Keycloak, Chromium, anvil). Keycloak for identity. Sizes per step |
| 4 | Principles and scope | "AI analysis" could slide into AI judgments. Simulators could look like government decisions. Chain trust needed proof beyond Sila's word. Stage 3–4 work was creeping in | AI reads only (§9, ground rule 2). The KGAC simulator is off by default and labelled with KGAC's reference. Open-source verifier (7.8). Stage 3–4 left out except named adapters (§13) |
| 5 | Consistency | Two rules modules (kyb, guide) were missing from the extraction step, and three file actions (tracking an agency approval, confirming the codes, moving dates) had no explicit step. Checked: dependencies run one way (0 → 1 → 2 → 3–6 → 7–8 → 12 → 9–11 → 14); every action in 22 §4 has a step; every gate has its condition and an owner; every outside input has a phase and a fallback | Added kyb and guide to 0.4, and the missing actions to 2.3 and 2.5. M4 moved before M5, so the pilot runs on sea waybills and paper bills while title comes later |
