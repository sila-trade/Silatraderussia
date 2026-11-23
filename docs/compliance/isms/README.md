# Sila's information security management system

The management system ISO/IEC 27001:2022 asks for, the standard CargoX is certified to. Written 6 October 2026, from
what the code, the tests and the hosting do today; each control names where it lives and what holds it. The
certification audit itself is by an accredited body. Everything up to it is here. Data residency (hosting in Russia)
is out of this set by the owner's decision of 6 October and stays in `../SECURITY.md`.

| Document | What it answers (clause of ISO/IEC 27001:2022) |
|---|---|
| This page | Context, scope, leadership, policy, objectives, roles (4, 5, 6.2, 7) |
| [risks.md](risks.md) | How risks are assessed and treated, and the register (6.1, 8.2, 8.3) |
| [soa.md](soa.md) | Statement of applicability: all 93 Annex A controls, applied or not and why, and where (6.1.3 d) |
| [policies.md](policies.md) | The topic-specific policies (5.2, A.5.1) |
| [incident-response.md](incident-response.md) | Incidents, from detection to the regulators' clocks (A.5.24 to A.5.28) |
| [continuity.md](continuity.md) | Backups, restore, recovery objectives (A.5.29, A.5.30, A.8.13, A.8.14) |
| [privacy.md](privacy.md) | Personal data: records of processing, rights, retention, sub-processors, the screening assessment (A.5.34) |
| [disclosure-policy.md](disclosure-policy.md) | How researchers report a vulnerability (draft: published with the owner's approval) |
| [pentest.md](pentest.md) | The scope and rules for the annual penetration test, and the OWASP ASVS self-check (A.5.35, A.8.29) |

## Context (4.1, 4.2)

Sila carries trade documents between the parties to a shipment and the bodies that decide on it (customs, the
agencies, banks), records each step in a verifiable ledger, and puts deliveries and eBL title moves on a public chain.
What it holds is other companies' commercial documents, the personal data of the people who act for them, and records
that have to hold as evidence.

Interested parties and what they need from Sila's security:

| Party | Requirement |
|---|---|
| Trading companies, brokers, forwarders, carriers | Their documents seen only by the parties they release them to; nothing changed without trace |
| Customs (the FCS), Rosselkhoznadzor, Rospotrebnadzor and the other controlling bodies | Shared files only as shared; officers' views logged; decisions stay theirs |
| Banks | Documents examined as presented, each signed and verifiable |
| Regulators | Roskomnadzor (152-ФЗ: personal data, breach notice within 24 hours), FSTEC (the protection of information systems), the electronic signature law (63-ФЗ), AML/CFT law (115-ФЗ), the GDPR for EU people |
| Sila's owner | A record that holds as evidence; certification as CargoX has |

## Scope (4.3)

The Sila platform: the web application and its public site, the application server and its API, sign-in (Keycloak),
the database, the background work (e-mail, screening, due diligence, the ledger and the chain worker), the smart
contracts and the keys that sign for them, the source code and the build, and the people who run them. Hosting
providers are in scope as suppliers (A.5.19 to A.5.23), not as Sila's own facilities.

## Leadership and policy (5)

The owner is top management: approves this system and its policies, assigns the roles, provides what it needs, and
reviews it once a year and after any major incident or change.

**Information security policy.** Sila protects the confidentiality, integrity and availability of the documents and
records its users entrust to it, and of their personal data. Every document is seen only by those its owner releases it
to; every step is recorded, signed where it binds, and can be verified by anyone holding the document; nothing is
changed or removed without trace. Sila meets the law and regulation that applies to it, and the commitments it makes
to its users. Risks are assessed and treated by the method in `risks.md`. Everyone who works on Sila follows the
policies in `policies.md` and reports any weakness or event at once. This system is improved continually.

## Roles (5.3)

| Role | Held by | Responsibilities |
|---|---|---|
| Owner (top management) | The founder | Approves policy, risks accepted and resources; management review |
| Information security officer | The owner, until appointed | Runs this system; risk register; incidents; supplier reviews; internal audit plan |
| Engineering | Whoever changes the code | Secure development (policies.md §5); fixes from vulnerability findings within the deadlines |
| Sila administrators | Named in the product (Sila's own seats) | Users and organisations; the sandbox; never production keys |
| Data protection contact | The owner, until appointed | Data subjects' requests; breach notices to Roskomnadzor and data protection authorities |

No one approves their own change to production alone where a second person exists (A.5.3); while the team is one
person, every change passes CI and is kept in the history.

## Objectives (6.2)

| Objective | Measure | Target |
|---|---|---|
| No document seen beyond its release | Isolation and route tests in CI | 100% pass on every build |
| Every route refuses the unauthenticated | `server/test/unauthenticated.test.ts` | 100% pass |
| No known high vulnerability in what ships | `npm audit` in CI | 0 high or critical |
| Recover from loss | Restore drill (continuity.md) | RPO ≤ 24 h, RTO ≤ 8 h; drilled every 6 months |
| Incidents handled on time | Incident log | Roskomnadzor notice within 24 h of a personal data breach |
| Findings closed | Vulnerability log | Critical 7 days, high 30 days, medium 90 days |

## Support (7)

- Competence and awareness: everyone with access to production reads the policies when they start and each year, and
  signs that they have (the record is kept with this system).
- Communication: security notices to users through the product and e-mail; to authorities per incident-response.md.
- Documented information: this folder, versioned in the repository; changes go through review like code.

## Operation, evaluation, improvement (8, 9, 10)

- Risks are reassessed each year and on any significant change (a new party type, a new integration, a new host).
- Monitoring: CI on every change (tests, audits, Slither, secret scan, ZAP baseline); the server's job health
  (`/api/health/jobs`); logs and the audit trail.
- Internal audit: once a year, against this system and Annex A, by someone other than the person who runs it
  (an outside reviewer while the team is small).
- Management review: once a year: audit results, incidents, objectives, risks, changes, resources.
- Nonconformities: logged with the cause, the correction and what stops it happening again.
