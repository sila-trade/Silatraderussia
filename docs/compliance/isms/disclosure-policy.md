# Vulnerability disclosure policy

**Draft.** This is legal text: it is published on the site and linked from `/.well-known/security.txt` only once the
owner approves it, with any reward decided then.

## Reporting

If you find a weakness in Sila, tell us at the address in `/.well-known/security.txt`. Say what you found, where, how to
reproduce it, and what it lets someone do. Screenshots or a short proof help; a working exploit against other people's
data does not. Write in Russian or English.

## What is in scope

- The Sila web application and its API (the app server and everything under `/api/`).
- Sign-in (Sila's Keycloak realm and its pages).
- The public site.
- The public verification pages and the ledger's proofs.
- Sila's smart contracts, as published.

## What is not

- Denial of service, load or volume testing, and anything that degrades the service for others.
- Social engineering of Sila's team or users, phishing, and physical access.
- The hosting providers' and other third parties' own systems (report to them).
- Reports from automated scanners without a demonstrated effect; missing headers or best practices without an
  exploitation path; self-XSS; clickjacking on pages with no state-changing action; user enumeration through timing
  alone; spam or rate limits on forms with no further effect.

## Rules for testing

- Use the sandbox and accounts you create yourself. Do not access, change or delete data that is not yours; if you
  reach someone else's data, stop, do not keep it, and tell us.
- No more than needed to show the problem: one request to prove access, not a download.
- No automated scanning faster than a person would browse.
- Give us time to fix it before telling anyone else (see below).

## What we do

- Acknowledge your report within 3 working days.
- Tell you within 10 working days whether we confirm it and how serious we judge it.
- Fix confirmed problems within: critical 7 days, high 30 days, medium 90 days, low at the next release, and tell you
  when it is fixed.
- Credit you, by name or handle, once fixed, if you wish.
- Agree a disclosure date with you, normally once fixed or 90 days after your report, whichever is first.

## Safe harbour

If you act in good faith and within these rules, Sila will not bring civil action against you or report you to the
authorities for your testing, and will say so if someone else does. This is Sila's commitment only: it cannot waive
the law (the Criminal Code of the Russian Federation, chapter 28, on crimes in computer information, or the law where
you are), and it does not
cover third parties' systems.

## Rewards

[The owner's decision: none, recognition only, or a range per severity. CargoX pays up to EUR 1,500 a finding.]
