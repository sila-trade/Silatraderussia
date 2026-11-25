# Statement of applicability (ISO/IEC 27001:2022, Annex A)

Every control in Annex A, whether Sila applies it, why, how and where. Status: **in place** (implemented and held by a
test, a CI check or a record), **partly** (implemented in part; what is missing is named), **planned** (decided, not yet
done), or **not applicable** (with the reason). Paths are in this repository. Reviewed with the risk register
(`risks.md`); approved by the owner.

## 5. Organisational controls

| # | Control | Applies | How and where | Status |
|---|---|---|---|---|
| 5.1 | Policies for information security | Yes | `README.md` (policy), `policies.md` (topic policies); reviewed yearly | In place |
| 5.2 | Information security roles and responsibilities | Yes | `README.md`, Roles | In place |
| 5.3 | Segregation of duties | Yes | Every change passes CI before deploy; Sila admins hold no production keys; officers and agencies see only what is shared with them (`web/src/lib/sila/policy.ts`) | Partly: one-person team, so a second reviewer for changes waits on hiring |
| 5.4 | Management responsibilities | Yes | `README.md`, Leadership; policies acknowledged yearly | In place |
| 5.5 | Contact with authorities | Yes | `incident-response.md`: Roskomnadzor (24-hour breach notice), FSTEC, the police, EU data protection authorities | In place |
| 5.6 | Contact with special interest groups | Yes | DCSA (eBL standards), the EEC's registers and the agencies' published sources (the regulation watcher), npm and GitHub advisories | In place |
| 5.7 | Threat intelligence | Yes | Dependency advisories in CI (`npm audit`); sanctions lists daily; the regulation watcher; vendor security bulletins (Keycloak, Next.js, Node) followed | Partly: no paid feed |
| 5.8 | Information security in project management | Yes | Every feature names its security effect in its ADR (`docs/adr/`); new routes are swept by `unauthenticated.test.ts` automatically | In place |
| 5.9 | Inventory of information and other associated assets | Yes | `risks.md`, Assets | In place |
| 5.10 | Acceptable use of information and other associated assets | Yes | `policies.md` §1 | In place |
| 5.11 | Return of assets | Yes | `policies.md` §9: accounts closed, devices wiped, keys rotated when someone leaves | In place |
| 5.12 | Classification of information | Yes | `policies.md` §2: public, internal, confidential (users' documents and personal data), restricted (keys, secrets) | In place |
| 5.13 | Labelling of information | Yes | In the product, by who it is released to (release on consent, ADR 0014); documents carry their fingerprint and Sila's verify reference | In place |
| 5.14 | Information transfer | Yes | Documents move only inside Sila, over TLS; e-mail carries notices and links, never documents; eBLs between platforms signed (DCSA PINT, `server/src/dcsa/`) | In place |
| 5.15 | Access control | Yes | `web/src/lib/sila/policy.ts` checks every action, on the server too; projections give each viewer only their part (`server/src/core/projection.ts`) | In place: `server/test/isolation.test.ts`, `release.test.ts` |
| 5.16 | Identity management | Yes | Keycloak: one identity per person, verified e-mail; seats per company; people leave a team and their access and chain keys end (ADR 0022) | In place |
| 5.17 | Authentication information | Yes | Passwords of 12+ characters checked against a common-password list; authenticator app or passkeys offered; secrets never in the repository (`scripts/secret-scan.mjs` in CI) | In place |
| 5.18 | Access rights | Yes | Company admins add and remove members; roles are switches (admin, authorised signatory); customs heads assign officers; every change in the audit log | In place |
| 5.19 | Information security in supplier relationships | Yes | `privacy.md`, Sub-processors; suppliers chosen for their certifications | In place |
| 5.20 | Addressing information security within supplier agreements | Yes | Providers' standard terms with data processing addenda (Render, Neon, Google) | Partly: signed DPAs to be filed per supplier |
| 5.21 | Managing information security in the ICT supply chain | Yes | Dependencies pinned by lockfiles, audited in CI; contracts on OpenZeppelin, pinned; Keycloak image pinned by version | In place |
| 5.22 | Monitoring, review and change management of supplier services | Yes | Yearly supplier review (`policies.md` §8); status pages followed | Planned: first review at the next management review |
| 5.23 | Information security for use of cloud services | Yes | Render (app, sign-in, site), Neon (database), both ISO 27001 / SOC 2; TLS everywhere; secrets in the provider's environment only | In place |
| 5.24 | Incident management planning and preparation | Yes | `incident-response.md` | In place |
| 5.25 | Assessment and decision on information security events | Yes | `incident-response.md`, Severity | In place |
| 5.26 | Response to information security incidents | Yes | `incident-response.md`, Playbooks | In place |
| 5.27 | Learning from information security incidents | Yes | Post-incident review within 10 working days, actions tracked | In place |
| 5.28 | Collection of evidence | Yes | The ledger (hash-chained, anchored) and the audit log are evidence by design; server logs kept with their timestamps | In place |
| 5.29 | Information security during disruption | Yes | `continuity.md` | In place |
| 5.30 | ICT readiness for business continuity | Yes | `continuity.md`: RPO and RTO, restore drill | Partly: the first drill is scheduled |
| 5.31 | Legal, statutory, regulatory and contractual requirements | Yes | `../SECURITY.md`, The regulations that apply | In place |
| 5.32 | Intellectual property rights | Yes | Dependencies' licences checked (MIT, Apache, BSD, ISC); TradeTrust contracts used unmodified under their licence | In place |
| 5.33 | Protection of records | Yes | Append-only ledger, per-file hash chains, Merkle batches anchored on a public chain (ADR 0009); documents versioned, never overwritten | In place: `server/test/ledger.test.ts`, `anchor.test.ts` |
| 5.34 | Privacy and protection of PII | Yes | `privacy.md`; download of one's own data (`/api/auth/my-data`) | In place: `server/test/my-data.test.ts` |
| 5.35 | Independent review of information security | Yes | Yearly penetration test (`pentest.md`), external audit of the contracts before mainnet, the certification audit | Planned |
| 5.36 | Compliance with policies, rules and standards | Yes | CI enforces the technical rules on every change; the internal audit checks the rest | In place |
| 5.37 | Documented operating procedures | Yes | `README.md` at the repository root (run, deploy, operate), this folder | In place |

## 6. People controls

| # | Control | Applies | How and where | Status |
|---|---|---|---|---|
| 6.1 | Screening | Yes | Background and reference checks before production access, in proportion to the role | Planned: with the first hire |
| 6.2 | Terms and conditions of employment | Yes | Security and confidentiality duties in every contract | Planned: with the first hire |
| 6.3 | Information security awareness, education and training | Yes | Policies read on joining and yearly; secure coding guidance in `policies.md` §5 | Partly |
| 6.4 | Disciplinary process | Yes | Breach of policy handled under the employment contract | Planned: with the first hire |
| 6.5 | Responsibilities after termination or change of employment | Yes | Confidentiality continues; access closed the same day (`policies.md` §9) | In place |
| 6.6 | Confidentiality or non-disclosure agreements | Yes | With staff, contractors and the penetration testers | Planned: with the first contract |
| 6.7 | Remote working | Yes | `policies.md` §7: managed device, disk encryption, screen lock, no production data on personal devices | In place |
| 6.8 | Information security event reporting | Yes | Staff report at once to the information security officer; outsiders through `security.txt` and the disclosure policy | In place |

## 7. Physical controls

Sila runs on cloud providers' data centres and has no premises of its own holding information. The providers'
physical controls are covered by their ISO 27001 certificates and SOC 2 reports, reviewed as suppliers (5.19 to 5.23).

| # | Control | Applies | How and where | Status |
|---|---|---|---|---|
| 7.1 | Physical security perimeters | Supplier | Render's and Neon's data centres (their certifications) | In place (supplier) |
| 7.2 | Physical entry | Supplier | As 7.1 | In place (supplier) |
| 7.3 | Securing offices, rooms and facilities | No | No office holds Sila's information; work devices per 7.9 | Not applicable |
| 7.4 | Physical security monitoring | Supplier | As 7.1 | In place (supplier) |
| 7.5 | Protecting against physical and environmental threats | Supplier | As 7.1; the database replicated by the provider | In place (supplier) |
| 7.6 | Working in secure areas | No | No secure areas of Sila's own | Not applicable |
| 7.7 | Clear desk and clear screen | Yes | `policies.md` §7: screen lock, no printed user documents | In place |
| 7.8 | Equipment siting and protection | Supplier | As 7.1 | In place (supplier) |
| 7.9 | Security of assets off-premises | Yes | Work devices encrypted, locked, never left unattended (`policies.md` §7) | In place |
| 7.10 | Storage media | Yes | No removable media for user data; backups stay with the database provider | In place |
| 7.11 | Supporting utilities | Supplier | As 7.1 | In place (supplier) |
| 7.12 | Cabling security | Supplier | As 7.1 | In place (supplier) |
| 7.13 | Equipment maintenance | Supplier | As 7.1 | In place (supplier) |
| 7.14 | Secure disposal or re-use of equipment | Yes | Work devices wiped before disposal or re-use; providers' media sanitisation per their certifications | In place |

## 8. Technological controls

| # | Control | Applies | How and where | Status |
|---|---|---|---|---|
| 8.1 | User end point devices | Yes | `policies.md` §7 | In place |
| 8.2 | Privileged access rights | Yes | Sila's admin workspace separate from companies' seats; admin actions in the audit log; production and provider consoles with their own second factor; the sandbox's seat-opening only where `SANDBOX=on` | In place |
| 8.3 | Information access restriction | Yes | 5.15; documents released per party; customs sees shared files at its post only; request links scoped to one file and request | In place: `isolation.test.ts`, `unauthenticated.test.ts` |
| 8.4 | Access to source code | Yes | Private repository; branch pushes by named accounts; secrets never committed (`scripts/secret-scan.mjs` in CI) | In place |
| 8.5 | Secure authentication | Yes | Keycloak: brute-force protection (10 failures, waits up to 15 minutes), password policy, second factor offered, passkeys; sessions `HttpOnly`, `Secure`, `SameSite=Lax`; idle timeout 30 minutes for customs and Sila staff, 12 hours otherwise; consequential acts signed again (ADR 0011) | In place: `server/test/api.test.ts`, `sign.test.ts` |
| 8.6 | Capacity management | Yes | Job health (`/api/health/jobs`); rate limits per address and user (`server/src/auth/ratelimit.ts`); the provider's metrics | In place |
| 8.7 | Protection against malware | Yes | Uploads read by their bytes (PDF and images only), PDFs with JavaScript, launch actions, embedded files, forms that submit data, rich media or XFA refused (`server/src/lib/scan.ts`); ClamAV scan of every upload where `CLAMAV` is set (fails closed); files served with `nosniff` and their own type | In place: `server/test/scan.test.ts` |
| 8.8 | Management of technical vulnerabilities | Yes | `npm audit` in CI (a high finding fails the build), Slither on every contract, OWASP ZAP baseline on every build, yearly penetration test; deadlines in `policies.md` §6 | In place |
| 8.9 | Configuration management | Yes | Infrastructure as code: `render.yaml`, `Dockerfile`s, the Keycloak realm (`infra/keycloak/realm-sila.json`), site headers (`infra/render/site-headers.json`); configuration validated at start (`server/src/config.ts`) | In place: `server/test/config.test.ts` |
| 8.10 | Information deletion | Yes | `privacy.md`, Retention; request links and bank spaces close; sessions expire | Partly: scheduled purge after retention to be added with the first real data |
| 8.11 | Data masking | Yes | Other companies' people shown by name only, their e-mail withheld; logs drop cookies, link and CSRF tokens; Verify by number shows no signer or fingerprint | In place: `isolation.test.ts` |
| 8.12 | Data leakage prevention | Yes | Documents never sent by e-mail; downloads only to those released to; API answers `no-store` and same-origin only; frames only by Sila's own pages | In place |
| 8.13 | Information backup | Yes | `continuity.md`: the provider's point-in-time restore, plus a daily logical export kept apart | Partly: the daily export to be scheduled |
| 8.14 | Redundancy of information processing facilities | Yes | The database provider's replicated storage; stateless app instances; the ledger's anchors outside Sila on a public chain | Partly: one app instance on the free plan |
| 8.15 | Logging | Yes | Request logs (secrets redacted), the audit log of every action, Keycloak's sign-in and admin events (90 days), the ledger | In place |
| 8.16 | Monitoring activities | Yes | Job health endpoint for an uptime monitor; failed sign-ins in Keycloak; refused uploads and chain acts logged | Partly: alerting to a channel to be connected |
| 8.17 | Clock synchronization | Yes | Providers' NTP-synchronised hosts; all times stored in UTC; the chain's block times as an outside clock | In place |
| 8.18 | Use of privileged utility programs | Yes | Database and provider consoles only for named people with a second factor; scripts that change data run through the product's commands | In place |
| 8.19 | Installation of software on operational systems | Yes | Production runs only images built by CI from the repository; no shell changes in production | In place |
| 8.20 | Networks security | Yes | TLS on every connection, HSTS; database reachable only with its credentials over TLS; Keycloak's admin API only with a client secret | In place |
| 8.21 | Security of network services | Yes | Providers' managed networks, DDoS protection at their edge | In place (supplier) |
| 8.22 | Segregation of networks | Yes | App, sign-in and database as separate services; the sandbox apart from any production deployment | In place |
| 8.23 | Web filtering | Yes | Content security policy: scripts from Sila only and inline scripts pinned by hash, no `unsafe-eval`, no plugins, frames only from Sila; outbound calls only to configured services | In place |
| 8.24 | Use of cryptography | Yes | `policies.md` §3: TLS 1.2+, SHA-256 fingerprints, EIP-712 signatures (secp256k1), RSA/ECDSA for DCSA, tokens sealed with the app secret (AES-256-GCM), passwords by Keycloak (PBKDF2 or Argon2) | In place |
| 8.25 | Secure development life cycle | Yes | `policies.md` §5: ADRs, review, tests per change, CI gates | In place |
| 8.26 | Application security requirements | Yes | Every action has a rule in `policy.ts`; every route is swept unauthenticated; every write carries a CSRF token; inputs validated (zod) | In place |
| 8.27 | Secure system architecture and engineering principles | Yes | `docs/architecture/`: least privilege, one rule core shared by browser and server, decisions with their owners, evidence by default | In place |
| 8.28 | Secure coding | Yes | TypeScript strict, lint, parameterised SQL only, no `eval`, output encoded by React; contracts on audited libraries, fuzz and invariant tests | In place |
| 8.29 | Security testing in development and acceptance | Yes | Unit, isolation, unauthenticated-route, live end-to-end, contract fuzz and invariant tests; Slither; ZAP baseline; penetration test yearly | In place |
| 8.30 | Outsourced development | Yes | None today; any contractor follows `policies.md` §5 and works through CI | Not applicable today |
| 8.31 | Separation of development, test and production environments | Yes | Local and CI environments with test data only; the hosted sandbox holds test data only (`SANDBOX=on`); production separate, with its own keys | In place |
| 8.32 | Change management | Yes | Every change a commit, through CI, deployed from a green build; migrations versioned (`server/drizzle/`) | In place |
| 8.33 | Test information | Yes | Tests use the example scenario and generated companies, never real users' data | In place |
| 8.34 | Protection of information systems during audit testing | Yes | Penetration tests against a copy or the sandbox, agreed scope and window (`pentest.md`) | In place |
