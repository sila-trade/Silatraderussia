# Library: plan (29 October)

The owner's idea: one record of the trade law in force, organised and readable on the platform, for brokers, customs,
Sila's admin and possibly importers. Typeset text from the published instruments, not scans, kept current, and the
same record Sila's own rules read from.

## What Sila already has

- **The corpus** (ADR 0025): 43 instruments held article by article in `web/public/law/` (Russia's laws, codes and
  decrees, the EAEU's treaty, Customs Code and the Commission's decisions, the technical regulations), verbatim, from
  their official sources, with where and when each was read.
- **The registry** (`law.ts`): the bodies, every instrument a rule cites, and how a rule cites an article. A test fails
  when a rule cites something the corpus doesn't hold.
- **A reader for one article** (`LawView`), opened from a rule's citation.
- **The regulation watcher**: it reads each source for changes and sends a change to Sila's reviewer.

## What is added

- **Customs' circulars and instructions.** The 264 dated since January 2022 (129 read; 135 in the zip), then the older
  ones that are still in force. Each has its number, date, issuer and subject, its text proofread against the published
  page, and the published PDF with its fingerprint.
- **Status on every instrument**, read from the instruments themselves: in force; amended by; replaced by; ended on (a
  measure for a fixed term, such as rebar's 10% to 30 May 2025); or postponed (nicotine's 100%, 101/2022). Each status
  links to the instrument that set it.
- **Where Sila applies it**: the rules and tariff lines that rest on the instrument. A circular that changes a rate or
  imposes a ban shows the lines it touches.
- **The library screen**, for every party that has it:
  - search in Russian and English;
  - filters: subject (documents and the declaration; duty, exemptions and anti-dumping; bans and lifts by origin; the
    agencies' controls; brokers and procedures; free zones), issuer, year, and in force or not;
  - "Changed recently", at the top.
  An instrument's page leads with its status and what it changes, then the text, then the published PDF.
- **Upkeep in one place.** Sila's admin uploads a new circular's PDF. Sila reads it into text, and the reviewer
  proofreads it, sets its status and links, and publishes. The rules that rest on it are reviewed in the same step.
  The Russian government's sites answer only from inside Russia, so watching them waits for hosting in Russia.

## Within the principles

- **Nothing summarised as if it were the law.** The text is the publisher's. Sila's own words are limited to the
  subject, the status and the links, each traceable to the instrument that set it.
- **Russian is the authentic text.** The English beside it is the official or aligned translation where one exists,
  and otherwise Sila's, marked as translated.
- **AI only reads the uploaded PDF into text.** A person proofreads it before it is published, the same as any upload.

## The owner's decisions (29 October, night)

- **More than laws.** The library holds everything Sila already applies, organised to be looked up: the goods codes
  (each line's duty, agencies, bans, measures, requirements and certificates), the requirements by body, the
  certifications and conformity schemes, the bodies, and the laws, regulations, customs instructions and circulars,
  with their status.
- **Who sees it.** Customs representatives, Russian importers and customs. Not suppliers, for now.
- **In Russian.** The official Russian text, as its source publishes it.

## Built (29 October, night): the first cut

"Library" in the menu of customs representatives, customs and Russian importers (`/broker/library`, `/customs/library`,
`/trade/library`), in three tabs. Each reads what Sila already applies; nothing in it is a rule of its own.
- **Goods codes.** Search the tariff by code or goods. A line's page gives:
  - the duty, and the postponed rate where customs postponed it (101/2022);
  - who releases it, its unit, and the bodies that bar it;
  - the anti-dumping duty in force on it, by producer (16/2025, 25/2025);
  - every requirement that fires on it, always or depending on the file, with the articles each rests on;
  - the test or conformity group each releasing authority puts it in, with the proof it accepts. This is the same
    lookup the agencies' desks use (`groupFor`, `acceptedFor`).
- **Regulations.** The requirements by body, the laws and instructions article by article, and the bodies. This is the
  corpus view Sila already had (`LawCorpus`).
- **Customs circulars.** Customs' list since January 2022: 262 circulars and instructions. Each has:
  - its number, date and subject;
  - its Russian title as published, and the English marked as Sila's translation;
  - the link to customs' PDF;
  - where Sila applies it, the instrument it rests on (11 so far).
  The list can be searched in either language, by number and year, and filtered by subject. It is shown in pages.

Tests: `server/test/library.test.ts`.

Not in it yet:
- the circulars' text (the zip);
- each instrument's status (amended, replaced, ended);
- "Changed recently";
- the admin's upload and review;
- the cited articles in English, marked as translated.
Customs' list also carries its own staff notices (vacancies, an administrative transfer). They are shown under
"Administration" as customs lists them; whether to hide them is the owner's call.

## What it takes

- The zip, for the 135 circulars not in the folder.
- About three days' work:
  - data and status links for the circulars;
  - proofreading the text (the bulk);
  - the screens;
  - the admin's upload and review.
- It ships in the daily release like any batch.
