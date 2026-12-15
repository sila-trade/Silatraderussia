# Workplan: fixing the audit of 14 December 2026

The owner's answers, 14 December 2026: sila-ru is a product sandbox (no real participants); auto-deploy off, deploys only
through `scripts/deploy.mjs` after a passed release run and on the owner's word; scheduled runs follow the working branch;
the second factor stays optional; no control bodies in the prototype; Claude does every fix; one release. Questions of
law and practice are settled by the audit itself, with the basis in each card.

Everything is done on `claude/happy-euler-oet404`. Each fix runs `bash scripts/check.sh` with the lane it touches
(`--db` for server or database code), and its card's reproduction in `repro/` must turn from failing to passing. A fix
is recorded in `REGISTER.csv` (`status`, `fixed_in`, `note`). Size: S up to a day, M a few days, L more.

## 1. Security and the sandbox

| # | Cards | Fix | Size |
|---|---|---|---|
| 1.1 | SR-01 | The sandbox stays test-only by rule: with `SANDBOX` on, sign-up and invitations accept only reserved test addresses (`reservedEmail`); production without `SANDBOX` keeps requiring `HOST_COUNTRY`/`RU_PROXY` (`server/src/config.ts loadConfig`) | S |
| 1.2 | SR-02 | Staff mail view never shows links or codes; sandbox keeps links only under `TEST_ROUTES` (`ops.ts`, `outbox.ts`) | S |
| 1.3 | SR-03 | PDF splitting takes its memory from the budget before it starts, builds parts one at a time, refuses `busy`/`too_large` (`api.ts`, `kit.ts splitPdf`) | M |
| 1.4 | SR-05 | A lock per company and per file around each command, so concurrent commands can't duplicate (`execute.ts`) | M |
| 1.5 | SR-06, PS-03 | Erasing for good and the Finances ledger only for Sila admins, by a rule in `policy.ts` that the routes and the button both read | S |
| 1.6 | SR-19 | One list of the commands a link contact may send, in `policy.ts`, read by the server's registry | M |
| 1.7 | SR-14 | The monthly CSV neutralises a leading `= + - @` (`finance.ts journalCsv`) | S |

## 2. The trade flow

| # | Cards | Fix | Size |
|---|---|---|---|
| 2.1 | FD-01 | The carrier's documents (contract of carriage, vehicle papers, TIR approval, handover chain and power of attorney) go to whoever hired the carrier: the forwarder if named, else the importer on E and F terms, the supplier on C and D terms (Incoterms 2020 FCA B4, CPT A4); new owner `"carriage"` in `engine.ts ownerOf` and the road rows of `catalog.ts` | M |
| 2.2 | RL-01 | The declaration sheet for a component of goods in parts follows section X.2 of Decision 257: box 7 mark, box 31 numbering, box 44 with the decision (05012), the notice (05031) and an amending decision (05014); the last component's sheet carries the totals (`filing.ts`, `gov.ts`) | M |
| 2.3 | RL-01 (TR-03 open) | The files of one machine are linked by the classification decision's number, so the last component sees what came before | M |
| 2.4 | RL-02 | The parts check confirms the decision was issued to this declarant and this customs office (ТК ЕАЭС ст. 117 п. 3): `CLASSDEC` reads the holder's ИНН and the customs office (`doc-fields.ts`, `road.ts partsCheck`) | M |
| 2.5 | RL-04 | The "carriers" and "components" checks name their rule and norm (`engine.ts CHECK`, `check-law.ts`) | S |
| 2.6 | RL-05, PS-01, RL-08 | The summary specification becomes an Excel file (.xlsx) with country of origin, net weight and the declaration item number taken from `declItems`; numbers exact, codes as text, units in Russian (`summary-spec.ts`, `i18n.ts UNIT_RU`) | M |
| 2.7 | FD-02, FD-06 | One table of legal forms for the product; names transliterated by ICAO 9303 before comparing, in the carrier chain (`road.ts partyKey`) and in screening (`match.ts howSame`) | M |
| 2.8 | PS-02 | A shipment inside the Union asks for no freight invoice for customs value and promises no insurance addition (`catalog.ts`, `union: false`) | S |
| 2.9 | TR-01 open | The vehicle's lease as its own document row; the oversized-vehicle permit cited from its own act, read into the library first | S |

## 3. Banks and money

| # | Cards | Fix | Size |
|---|---|---|---|
| 3.1 | FD-03 | The seller's bank sees its work start when the documents are presented to it, not "finished" (`workflow/acts.ts leadAct`) | M |
| 3.2 | FD-04 | The seller and its bank can write to each other about the file (`policy.ts messageable`) | S |
| 3.3 | FD-05 | Every bank act carries the bank's reference (`actions.ts bankAct`, `receiveOriginals`) | S |
| 3.4 | FD-09 | A bank in two roles on one file sees both (`desk-page.ts bankRoleWords`) | S |
| 3.5 | FD-10 | No "present through your bank" where the rule forbids it (`bank-card.ts`) | S |
| 3.6 | FD-11 | The smallest top-up is the lowest fee step, 1,000 ₽ (`actions.ts requestInvoice`) | S |
| 3.7 | FD-12 | Finances no longer promises an advance VAT invoice and an УПД; they are built once Sila's Russian legal entity exists | S |

## 4. Screens, wording and law references

| # | Cards | Fix | Size |
|---|---|---|---|
| 4.1 | PS-04, FD-07 | English tariff line names in English (`tariff.ts lineName`) | S |
| 4.2 | PS-05 | The lists question's buttons wrap at phone width (`checklist.tsx`) | S |
| 4.3 | PS-06, SR-07 | One catalogue message about hosting for the FAQ, the security page and the policy; the policy says a second factor is offered to everyone | S |
| 4.4 | PS-07 | Library and FAQ wording: no single border crossing for the CMR, English and Russian say the same, rail in the FAQ | S |
| 4.5 | PS-08, PS-09 | A link page without its code says so; Finances opened without rights says so | S |
| 4.6 | PS-10 | Routes name the country once (`link-words.ts`) | S |
| 4.7 | PS-11 | The notice specification holds the Russian text and the test compares it | M |
| 4.8 | PS-12 | Demo people named in Cyrillic on Russian screens (`fixtures.ts`) | S |
| 4.9 | RL-03 | Decision 257 linked in its current edition (`scripts/law/sources.json`, `check-law.ts`) | S |
| 4.10 | RL-06 | The value signal's reason cites ТК ЕАЭС ст. 325 and 376–378, not the EU method (`signals.ts`) | S |
| 4.11 | RL-07, FD-14 | `22_FUNCTIONAL_SPEC.md` §4 and §6 say what the code does | S |

## 5. The release system and the docs

| # | Cards | Fix | Size |
|---|---|---|---|
| 5.1 | SR-04 | Render: auto-deploy off for sila-ru (a Render setting, done at this step on the owner's word of 14 December) | S |
| 5.2 | SR-08 | The weekly A–Z and the nightly load run test the working branch (the workflow files live on `main`: the change needs the owner's OK for that one commit on `main`, asked at this step) | S |
| 5.3 | SR-10 | The release run runs the core set once | M |
| 5.4 | SR-11 | `check.sh` runs a lane for screens and for the Keycloak realm | M |
| 5.5 | SR-12 | The coverage floor covers every rules-core file | S |
| 5.6 | SR-16 | `/api/health` names the commit | S |
| 5.7 | SR-09, FD-13, SR-15 | NEXT-STEPS §1 and README part 15 say what runs and how fees work | S |
| 5.8 | SR-13, SR-17, SR-18 | GDELT marked not built; `.env.example` says eBLs are on; ADR 0013 notes the removed LEI watch | S |

## 6. The release

1. The database lane on a clean stand (`bash scripts/check.sh --db`), and the reader gate.
2. Every reproduction in `repro/` passes; `REGISTER.csv` filled in.
3. One CI release run on the final commit.
4. One deploy to sila-ru with `scripts/deploy.mjs`, on the owner's word.
5. One note of what is in it in `docs/NEXT-STEPS.md`.

## Closed without a fix

- **FD-08:** no law gives air, rail or road carriers or agents a seat of their own; the party that hired the carrier
  uploads its papers (2.1).
- **TR-03, preliminary decision as an alternative:** dropped. A preliminary decision (ТК ЕАЭС ст. 23, code 05013) is not
  the classification decision for goods in parts (ст. 117, 289-ФЗ ст. 16, code 05012).
- **Control bodies (S-31 to S-36):** none in the prototype.
- **Second factor:** optional, by the owner's decision (the text is fixed in 4.3).

## Not in this release (backlog)

The electronic form of the summary specification (waits for ЕЭК Decisions 73 and 74 and Minfin Order 144н in the
library); Russian hosting and what waits on it (AR-08, AR-10, AR-11, PP-04, PP-10, SEC-13, RD-10, RF-06, RF-07); the
МВК's freezing decisions and ИНН matching; HEIC; MR3. (C3–C6 were done on 15 December after this release; C2 waits on the act table reading the commands' holds: `docs/build/PROCESS-MODEL.md`.) (The 253 notices not exercised turned out to be rows
no walk sends any more; the spec was rebuilt from every walk, PS-11.)
