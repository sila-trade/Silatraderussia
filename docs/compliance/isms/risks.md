# Risks: method, assets and register

## Method (6.1.2)

Each risk is scored for likelihood (1 rare … 5 almost certain) and impact (1 negligible … 5 severe: a user's
documents exposed, records that no longer hold as evidence, a regulator's sanction). Risk = likelihood × impact.
15 or more is treated at once; 8 to 14 within the quarter; under 8 may be accepted by the owner, in writing here.
Treatment: reduce (a control), avoid (stop the activity), transfer (a supplier or insurance), or accept. Scores are after
the controls in place; reassessed yearly and on any significant change.

## Assets (A.5.9)

| Asset | Classification | Owner | Where |
|---|---|---|---|
| Users' documents (PDFs) and their stated fields | Confidential | Each sending company; Sila holds them | Database (`blobs`, `docs`) |
| Shipment files, releases, messages, questions | Confidential | The file's parties | Database |
| People's personal data (names, e-mails, sign-in history, signatures) | Confidential (personal data) | Each person; Sila as controller | Database, Keycloak |
| Screening and due diligence results | Confidential (restricted to Sila's reviewers) | Sila | Database |
| The ledger and its anchors | Integrity-critical, public proofs | Sila | Database; the public chain |
| Keys: app secret, Keycloak client secrets, anchoring and relayer key, chain key seed, DCSA signing key, Gmail token | Restricted | Sila | Provider environment variables; never the repository |
| Source code, CI, contracts | Internal (contracts public once audited) | Sila | GitHub |
| Public site | Public | Sila | Render static site |
| Hosting accounts (Render, Neon, GitHub, Google, Proton) | Restricted | The owner | Providers, with second factors |

## Register

| # | Risk | L | I | Score | Treatment and controls (soa.md) | Owner |
|---|---|---|---|---|---|---|
| R1 | A company sees another's documents (an access rule wrong) | 2 | 5 | 10 | Reduce: rules in one core on browser and server (5.15, 8.3); isolation, release and unauthenticated-route tests on every build | Engineering |
| R2 | An account taken over (password reuse, phishing) | 3 | 4 | 12 | Reduce: password policy and common-password list, brute-force protection, passkeys and authenticator offered, consequential acts re-signed, idle timeouts (8.5) | ISO |
| R3 | Malicious upload harms a recipient (script in a PDF, malware) | 2 | 4 | 8 | Reduce: byte-type check, active-content refusal, ClamAV where configured, `nosniff` (8.7) | Engineering |
| R4 | Injection or XSS in the app | 2 | 5 | 10 | Reduce: parameterised SQL, React output encoding, content security policy with hashed scripts and no `unsafe-eval`, ZAP baseline, yearly pen test (8.23, 8.28, 8.29) | Engineering |
| R5 | A vulnerable dependency ships | 3 | 4 | 12 | Reduce: lockfiles, `npm audit` gate in CI, deadlines (8.8) | Engineering |
| R6 | A secret committed to the repository | 2 | 5 | 10 | Reduce: secret scan in CI, secrets only in provider environments (8.4, 5.17) | Engineering |
| R7 | Records altered without trace (insider, compromise) | 1 | 5 | 5 | Reduce: hash-chained ledger anchored on a public chain; documents versioned; audit log (5.33). Accepted at 5 | Owner |
| R8 | A chain key misused (relayer, company or person keys) | 2 | 4 | 8 | Reduce: keys derived from a seed held only in the provider environment, HSM in production; per-person keys disabled on leaving; contract roles split, admin by multisig before mainnet; contracts audited (8.24) | ISO |
| R9 | Database lost or corrupted | 2 | 5 | 10 | Reduce: provider's point-in-time restore, daily export kept apart, restore drill (8.13, continuity.md) | ISO |
| R10 | Provider outage (Render, Neon, Keycloak host) | 3 | 3 | 9 | Accept for the sandbox; for production, a paid plan with redundancy and a documented failover (8.14, 5.30) | Owner |
| R11 | Personal data breach not reported in time | 2 | 4 | 8 | Reduce: incident procedure with Roskomnadzor's 24-hour and the GDPR's 72-hour clocks (5.24 to 5.26) | DPC |
| R12 | Supplier mishandles data | 2 | 4 | 8 | Transfer and reduce: certified suppliers, data processing terms, yearly review (5.19 to 5.23) | ISO |
| R13 | The reader (AI) sends documents abroad or invents fields | 2 | 4 | 8 | Reduce: AI only reads uploads into fields the sender confirms (research/21); in production only through an in-country gateway (`config.ts` refuses otherwise) | Owner |
| R14 | Denial of service exhausts the free plan | 3 | 3 | 9 | Reduce: rate limits per address and user, body limits; provider edge protection (8.6) | Engineering |
| R15 | A Sila admin misuses the sandbox's seat opening | 2 | 3 | 6 | Reduce: only where `SANDBOX=on` with test data, every opening in the audit log. Accepted at 6 | Owner |
| R16 | Key person dependency (one-person team) | 4 | 3 | 12 | Reduce: everything in the repository and runbook; access recovery for every account with the owner (6.x as the team grows) | Owner |
| R17 | A third party's decision shown as Sila's (legal exposure) | 2 | 3 | 6 | Avoid: decisions stay with their owners, recorded with their references (CLAUDE.md principle; policy rules). Accepted at 6 | Owner |
| R18 | Sanctions or due diligence missed on a party | 2 | 4 | 8 | Reduce: every party screened daily (UN, EU, US, UK) and checked on coming into play and every 30 days (ADR 0021) | ISO |
