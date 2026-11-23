# Security and compliance

Where Sila stands on security, which regulations apply to it, and what CargoX holds that Sila doesn't yet. Written 6
October 2026. Each control names where it lives in the code and the test that holds it there.

## What protects the site and the product

| Area | What Sila does | Where | Held by |
|---|---|---|---|
| Transport | HTTPS only; HSTS (the public site's host sends a ten-year preload policy, the app server one year); every request upgraded to HTTPS on pages served over HTTPS | `server/src/app.ts`; Render | `server/test/api.test.ts` |
| Scripts | Every page carries its own policy: its inline scripts and style blocks pinned by SHA-256, every other script and stylesheet from Sila only, no plugins, no `<base>` elsewhere. The app server's header for each page names the same hashes, with the rest of the policy; no inline script or style runs that the build didn't pin. The API's answers run no script, but for the signing window's last page, whose one script is pinned by hash and which reflects nothing from its address | `web/scripts/csp.mjs` (part of `npm run build`); `server/src/app.ts`, `server/src/routes/oidc.ts`; `infra/render/site-headers.json` | the demo suite runs under it; `server/test/http-pages.test.ts` |
| Framing, sniffing, referrer, features | Pages can be framed only by Sila's own pages, which show real product screens on the site (`frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`); the API by nothing (`DENY`); no MIME sniffing; the referrer stops at Sila's origin; the camera for Sila's own pages only (scan-to-verify), no microphone, location, payment or USB | same | `server/test/api.test.ts` |
| The API | Answers are never cached (`no-store`), never read by another site (`Cross-Origin-Resource-Policy: same-origin`); every write carries a CSRF token tied to the session; session cookies are `HttpOnly`, `Secure`, `SameSite=Lax`; sign-in, links, commands, state reads, uploads, downloads, signatures, the reader and the ledger are rate-limited, well above a day's real work; one error handler answers with a code, the detail in the log | `server/src/app.ts`, `server/src/http/caller.ts`, `server/src/routes/oidc.ts` | `server/test/api.test.ts` |
| Sign-in | Keycloak: passwords of 12 characters or more, checked against a list of common passwords; a second factor offered to everyone and required of no one (the owner's decision; authenticator app or passkey, user verification required); ten failures and the account waits, up to 15 minutes; customs and Sila's staff sign in again after 30 idle minutes; a new sign-in e-mail needs a fresh sign-in and the old address can take the account back for a week; a newer reset or confirmation link ends the older ones; registration answers the same whether or not an address is known; sign-in and admin events kept 90 days | `infra/keycloak/realm-sila.json` | `server/test/api.test.ts` |
| Consequential acts | Signed: a passkey, a code or the password again, with the evidence kept and in the ledger (ADR 0011); a signature names the act and the file it was made for, and a command refuses one made for anything else; a bank on its link signs with a code Sila e-mails to the bank's own address (a bank is named only by an address at its domain), so holding the link isn't enough | `server/src/auth/signing.ts` | `server/test/sign.test.ts` |
| No one signed in | Every route of the API, read from the server itself, asked with no session and no link: only what is public by design answers (health, Verify and the ledger's proofs, the ТН ВЭД ЕАЭС tariff, sign-in's own steps, DCSA's signed endpoints), and none fails | `server/src/routes/` | `server/test/unauthenticated.test.ts` |
| Who sees what | Every action checks who may take it (`web/src/lib/sila/policy.ts`), on the server too; a company sees only its own files and, on each, only what was released to it; customs and the agencies see only what is shared with them; a request's link is seen only by the two companies it is between, and the e-mails Sila sends a company only by that company; a party named on a file is a company of the kind its role takes, never a public body or Sila, and is asked only for what it owes; a link works only while its request is open and its party is still on the file, and records who used it; a bank's decisions only by the importer and the bank | `server/src/core/` | `server/test/isolation.test.ts`, `release.test.ts`, `projection.test.ts` |
| Uploads | Size-capped; PDF and raster images only, the type read from the content not the name; PDFs with active content (JavaScript, launch actions, embedded files, forms that submit) refused, compressed parts included, in time proportional to the file, and a PDF whose parts can't be read is refused; malware scanned by ClamAV where `CLAMAV` is set, failing closed (files arriving over DCSA too); PNGs taken up to the standard 268 megapixels, their size read from the header before anything is decoded, and a large one shrunk line by line (libvips) before it goes into Sila's PDFs; the caller checked before the body is read; a byte budget per uploader, uploads stopped short of a full database (`STORAGE_LIMIT_MB`), and uploads nothing refers to swept; fingerprinted (SHA-256) and versioned | `server/src/lib/sniff.ts`, `server/src/lib/scan.ts` | `server/test/api.test.ts`, `scan.test.ts` |
| The record | Append-only, hash-chained per file, batched into Merkle roots and anchored (ADR 0009); each delivery and each eBL title move a token on the same chain, signed by the key of the person who acted, disabled on chain when they leave their company (ADR 0022); without a chain connected the records are still made and signed, and published with the backlog once one is; the chain carries a digest derived from each document's, not the document's own; anyone can verify a document, and the history beyond it is for the file's parties; `TRUNCATE` guarded on the append-only tables | `server/src/ledger/`, `server/src/chain/` | `server/test/ledger.test.ts`, `anchor.test.ts`, `chain.test.ts` |
| Contracts | Unit, fuzz and invariant tests; Slither on all three contracts in every build, nothing above informational (only the deadline-against-block-time detector left out); an external audit before mainnet | `contracts/` | CI, the contracts job |
| Secrets | In the environment only; every build scans the repository for keys, tokens and passwords and fails on one; the Gmail token encrypted at rest | `scripts/secret-scan.mjs`, `server/src/mail/gmail.ts` | CI, the server job |
| Logs | Request logs keep a request's method, path and the names of its query values, never cookies, headers' tokens or the values; one-time links are dropped from stored e-mails once sent; every action is in the audit log with who and when | `server/src/app.ts` | `server/test/api.test.ts` |
| E-mail | No bursts: the same e-mail to an address once in 30 minutes, at most 30 workflow e-mails an address an hour and 300 a company or link has sent for it; a conversation e-mails once until read; invitations and account e-mails limited per company, person and address. Past a limit the e-mail is held and the notice stays in Sila | `server/src/mail/burst.ts`, `server/src/auth/ratelimit.ts` | `server/test/mail-burst.test.ts` |
| Resources | Streams per session capped and rechecked; state reads shared while in flight; downloads streamed, a few at a time; Sila's PDFs built once per document set, their text wrapped in one pass; PDF inflation budgeted; a request timeout; outbound fetches with a total deadline and a size cap; the public verifier, ledger history and health probe indexed, paged or cached | `server/src/routes/api.ts`, `server/src/app.ts`, `server/src/pdf/kit.ts`, `server/src/lib/` | `server/test/resources.test.ts` |
| Client address | Taken from the proxies Sila runs behind, by their count (`TRUST_PROXY`), never from what the client writes; used for rate limits and signature evidence | `server/src/app.ts` | `server/test/http-pages.test.ts` |
| Due diligence | Every party screened daily and checked when it comes into play (ADR 0021) | `server/src/screening/`, `server/src/diligence/` | `server/test/screening.test.ts`, `diligence.test.ts` |
| Personal data | Each person downloads what Sila holds on them (Account → Your data); records of processing, rights, retention and sub-processors written down | `server/src/routes/auth.ts` (`/api/auth/my-data`); `isms/privacy.md` | `server/test/my-data.test.ts` |
| Scanning the running app | OWASP ZAP's baseline scan against the live build in every CI run, its report kept with the run | `.github/workflows/ci.yml` | CI, the live job |
| Disclosure | `/.well-known/security.txt` (RFC 9116) names where to report a problem; a disclosure policy drafted (`isms/disclosure-policy.md`) | `web/public/.well-known/security.txt` | |
| Dependencies | `npm audit` on what ships: no known advisories (6 October 2026) in the web app, the server or the contracts, checked in every build (a high one fails it). The advisories left are in development tools only (ESLint's Next.js config, drizzle-kit, node-forge in one test) | | CI, the server and web jobs |

## Open findings

What the review of 8 October 2026 found, what two batches of fixes on 9 October closed, and what is still open with the
fix proposed for each: `SECURITY_BACKLOG.md`.

## What the public site's host still needs

The public site is a static site on Render; its host sends only HSTS and `nosniff` today. The full set (content
security policy with `frame-ancestors`, `X-Frame-Options`, referrer and permissions policies, opener and resource
policies, caching for the built files) is in `infra/render/site-headers.json` and goes on with
`node infra/render/apply-site-headers.mjs` at the next deploy of the site.

## The regulations that apply

| Regulation | Why it applies | What it asks | Where Sila stands |
|---|---|---|---|
| Federal Law 152-ФЗ on personal data | Sila processes personal data of people in Russia (the people at each party, their e-mails and signatures) | Notice and purpose, consent where relied on (ст. 9), data subjects' rights (ст. 14), security (ст. 19), the data of Russian citizens collected into databases in Russia (ст. 18 п. 5), the operator's notification to Roskomnadzor (ст. 22), a breach reported to Roskomnadzor within 24 hours (ст. 21 п. 3.1), cross-border transfers notified (ст. 12) | Privacy notice published (`/privacy/`); records of processing, rights procedure and retention (`isms/privacy.md`); breach procedure with its 24-hour clock (`isms/incident-response.md`). Missing: hosting in Russia before real data (gate G1); the notification to Roskomnadzor |
| Government Decree 1119 of 2012 and FSTEC Order 21 of 2013: protecting personal data in information systems | Sila is such a system | A protection level for the system, and the measures for it | The technical controls above are in place; the level not yet set |
| Federal Law 149-ФЗ on information, and FSTEC Order 17 of 2013 for state information systems | Customs' and the controlling bodies' data is government data | Held as the state body's own requirements say, if Sila becomes part of a state information system | The sandbox holds test data only (Render, Frankfurt). Real customs data needs hosting in Russia and the body's own requirements: the owner's decision of provider |
| Federal Law 63-ФЗ on electronic signatures | Sila's records and signatures have to hold as evidence | Electronic documents signed with a simple, enhanced or qualified signature have legal effect as the law and the parties' agreement set | Every document fingerprinted and versioned, every signature with its evidence and in the ledger |
| Criminal Code of the Russian Federation, Art. 272 | Unauthorised access to Sila's information is a crime under it | | A disclosure policy can promise no civil action by Sila against a researcher acting in good faith; it can't waive the law |
| Federal Law 115-ФЗ on anti-money laundering and countering the financing of terrorism | The method Sila uses on every party | Customer due diligence, risk-based, sanctions screening | ADR 0021 |
| EU GDPR and UK GDPR | People at EU and UK suppliers use Sila | A lawful basis, notice, rights, records of processing, safeguards for transfers out of the EU and UK | Notice published; records of processing, rights, sub-processors with their transfer terms, and the screening's impact assessment (`isms/privacy.md`). Missing: an EU representative if Sila serves EU suppliers at scale |

## What CargoX holds, and Sila's path to each

| CargoX | Sila today | What it takes | Cost |
|---|---|---|---|
| ISO/IEC 27001:2022 certificate (since January 2024) | The technical controls above, in code and tested; the management system written (`isms/`: scope, risk register, statement of applicability for all 93 controls, policies, incident response, continuity, privacy) | Run it for a period (internal audit, management review), then a certification audit by an accredited body | The audit is paid (quotes needed) |
| An annual third-party security assessment (2025) | Automated checks (headers, dependencies, the test suites, ZAP); the test's scope and rules and an OWASP ASVS level 2 self-check written (`isms/pentest.md`) | A penetration test of the app server, the sign-in and the API by a recognised firm | Paid |
| A bug bounty (up to EUR 1,500 a finding) | `security.txt`; the policy drafted (`isms/disclosure-policy.md`: scope, rules, deadlines, safe harbour) | Publishing it; rewards optional | Free without rewards |
| ICC DSI / Digital Governance Council statement of assurance for MLETR (eBLs) | eBLs in the file: one holder at a time, every handover signed and on the record, surrender ends it; DCSA interop | The DGC's assessment against MLETR's reliability criteria | Paid |
| International Group of P&I Clubs approval (eBL system) | As above | An application with the eBL rulebook, the legal framework and insurance, once carriers issue eBLs in Sila | Application and insurance |
| GDPR compliance (an EU company) | Notice published | The GDPR line above | Mostly documents |

## Waiting on the owner

- Apply the public site's headers at the next deploy (`infra/render/apply-site-headers.mjs`).
- Hosting in Russia before real data (152-ФЗ), and the operator's notification to Roskomnadzor.
- The ISO 27001 management system is written (`isms/`); its approval, and when to book the certification audit and a
  penetration test (both paid).
- Backups apart from the database's host: storage under another account (`isms/continuity.md`).
- The disclosure policy's text (legal text), and whether to pay rewards.
