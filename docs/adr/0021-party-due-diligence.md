# 0021: Due diligence on every party, by one method

Date: 6 October 2026. Status: accepted.

## Context

Sila screened every company against the UN, EU and US Treasury (SDN) lists each day, watched verified companies'
records at the Global LEI register, and had Sila's reviewer check a foreign supplier's registry, signatory, bank account
and chamber of commerce from its papers. The owner asked for automatic AML/KYC checks on every supplier, as one method
for every party that comes into play. What was missing against a standard customer due diligence method (FATF
Recommendations 10, 12 and 22; Kuwait's Law 106 of 2013 and its executive regulations, which follow them):

- lists beyond the three: the UK's, and the US export-control and restricted-party lists;
- politically exposed persons among the people who act for a company;
- who owns the company;
- the risk of the countries involved;
- adverse media;
- the signs of a front company (a mail address on a free service, a domain registered last month, a bank account in
  another country);
- one risk rating and diligence level per party, from fixed rules.

The screens also said companies were screened against "UN, Kuwait, US and EU lists". Kuwait's national list is
announced by the committee implementing the Security Council's resolutions; it isn't published in a form a system can
read, so Sila doesn't screen against it. The line now names the lists Sila actually reads.

## Decision

Every party Sila deals with is checked the same way, automatically, when it comes into play (a company that registers,
a supplier the importer names, a forwarder, a shipping line or agent, a bank the importer shares a file with, a
brokerage), and again every 30 days and whenever its name or e-mail changes. Government bodies (customs, the agencies)
and Sila itself are not checked. Everything below uses free, public sources; nothing is decided by a model.

| Check | Source | Who | Found means |
|---|---|---|---|
| Sanctions and restricted-party lists | UN Security Council consolidated list; EU consolidated financial sanctions; US Treasury SDN; UK Sanctions List (FCDO); US Consolidated Screening List (the BIS Entity, Denied Persons, Unverified and Military End User lists, ITAR debarments, the non-SDN Treasury lists), daily | the company and everyone who acts for it | a possible match: an alert that holds the party until Sila's reviewer clears it or suspends the party (as before) |
| Politically exposed persons | Wikidata (public domain): people holding or who held a public position, found by name | everyone who acts for the company | a possible PEP for the reviewer: the same person (enhanced diligence) or not |
| Company registry | Global LEI register (GLEIF), by name and country | the company | its record (LEI, status, where and under what number it is registered); a lapsed or inactive record is a risk factor; no record is noted, not held against it (most small companies have no LEI) |
| Ownership | GLEIF's relationship records: direct and ultimate parent | the company, when it has an LEI | each parent is screened as a company and its country rated |
| Country risk | FATF's lists (high-risk jurisdictions subject to a call for action; jurisdictions under increased monitoring), countries under comprehensive embargo, as reference data with their source and date | the company's country, its bank account's, its parents' | a rule below |
| Adverse media | GDELT's news index, the company's name with financial-crime terms, the last three months | the company | articles for the reviewer: relevant or not |
| Contact domain | the company's e-mail: a free mail service; the domain's registration date from RDAP | the company | a free mail service, or a domain under six months old, is a risk factor |
| Bank account | the IBAN's check digits and country (no outside source) | the account on the company's record | an invalid IBAN, or one in another country than the company, is a risk factor |

**Risk, by fixed rules** (`web/src/lib/sila/diligence.ts`):

- **High**: an open or confirmed sanctions alert; a country under an FATF call for action or a comprehensive embargo
  (the company's, its bank account's or a parent's); a possible PEP not yet reviewed, or one the reviewer confirmed;
  adverse media the reviewer found relevant.
- **Medium**: a country under FATF increased monitoring (other than Kuwait, Sila's home jurisdiction, which Sila's own
  risk assessment covers); adverse media not yet reviewed; a registry record that is lapsed or inactive; a free mail
  service or a new domain; an invalid IBAN or one in another country.
- **Low**: none of these.

**Diligence level**: enhanced for high risk (the reviewer's decision with reasons recorded before the party is
verified, and its owners identified); standard otherwise; simplified for a bank with a valid LEI in a country with no
risk factor.

**Decisions stay with Sila's reviewer.** A finding is only a finding. The reviewer marks each one the same person or
not, relevant or not, and signs it; the risk follows from what is left. Counterparties see the party's verification
status (verified, on hold, not verified), never its risk rating or findings.

**Applications.** A party's application reaches Sila's reviewer once it is complete (a Kuwaiti company's papers all
given, a foreign supplier's checklist), and the checks run on it then: the reviewers hear it is ready once the results
are in. Each finding is weighed high (it can't be right as given: another company's file, a number other than the one
registered, an account failing its own digits, a possible sanctions match) or medium (it needs a look: a scan Sila
can't read, a free mail service, a lapsed LEI record). Nothing verifies or refuses a party by itself; verifying one with
a high finding takes the reviewer's reason, on the record.

## Consequences

- One method, on every party, from day one, at no cost. A paid provider (World-Check, Dow Jones, LexisNexis,
  ComplyAdvantage) can later replace or add to a source without changing the method: each source fills one check.
- Wikidata and GDELT are wide but not complete: a PEP or a news story they don't hold isn't found. The reviewer's
  checks of the papers stay.
- FATF's lists change three times a year and FATF's site blocks automated reads, so they are reference data with a
  date, updated after each plenary (the regulation watcher lists the page).
- Kuwait is under FATF increased monitoring since February 2026. Sila's records (verified parties, signed documents,
  a record no one can rewrite) are part of what a jurisdiction leaving that list has to show.
