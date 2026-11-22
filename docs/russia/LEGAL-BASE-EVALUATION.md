# Replacing Kuwait's legal base with Russia's: an evaluation

What it takes to swap the legal knowledge base for Russian and EAEU law, the goods codes for ТН ВЭД ЕАЭС, and to extend
the workflow for Russian practice, keeping the logic the code already runs on. Read with `README.md` (the work, piece by
piece) and `docs/russia/README.md` (the handover guide). Legal points are named for where to look; each is confirmed
against the act before it becomes a rule, as everywhere in Sila.

## 1. Verdict

It can be done without changing how Sila thinks. Every rule already stands on a cited article. Every requirement is
brought in by a trigger on the goods' codes and the file's facts, and every step of the workflow by what precedes it.
That chain carries no country. What carries Kuwait is the data each link reads: the texts, the tariff, the requirements,
the checks' rules and citations, the posts, the agencies' numbers. Those are replaced, mostly as data, through the
builders and tests that already guard them.

Three structural points decide the size of the job:

1. **Russia's tariff marks no agencies.** Kuwait's 12-digit lines carry the numbers of the agencies whose release they
   need, and 53 of the registry's triggers, the agency desks (`DESKS`) and about 30 other places read those numbers. In
   the EAEU, restrictions come from the EEC's lists, not from the tariff line. **Recommended:** derive the marks at
   build time from those lists, with the decision behind each mark. The tariff data already has a slot for marks the
   law sets that customs' own copy lacks (`marked`). The runtime, the triggers, the desks and the screens then run
   unchanged. The alternative, rewriting every trigger to read lists directly, touches far more code for the same
   result.
2. **"Из" codes.** The EEC's lists often name a code with "из" (ex): only part of what the code covers is on the list.
   Sila can't settle that from the code alone. The registry already has the right answer: a condition shown on the file
   for the deciding body to apply (`onList`, the `conditions` check), never a guess.
3. **The languages decision.** Every name and sentence is `Bi = { en, ar }`, about 3,000 catalogue entries and over 7,000
   pairs in the core. The law texts need Russian, which is authentic. Decision 1 in the README (a third slot, or the
   second slot as the deployment's language) has to be taken before the corpus is written, because every `Body`,
   `Instrument` and requirement carries `Bi`.

## 2. What the code holds today, and what each part becomes

| Part | Kuwait today | Becomes | Kind of work |
|---|---|---|---|
| Corpus texts `web/public/law/*.json` (built by `scripts/law/build.py` from `sources.json`) | 43 texts, 2.1 MB; GCC Common Customs Law (178 articles), Kuwaiti laws, ministerial resolutions | ТК ЕАЭС, 289-ФЗ, EEC decisions, technical regulations, federal laws; Russian text authentic | Data through the existing builder; a Russian segmenter ("Статья N.", "пункт", "подпункт") |
| Instrument registry `law.ts` (`INSTRUMENTS`) | 94 instruments, each with body, kind, source, status, `text: full / partial / reference` | The Russian instruments; same fields | Data |
| Bodies `law.ts` (`BODIES`) | 51 bodies; agencies keyed by KGAC numbers | ФТС, ЕЭК, Россельхознадзор, Роспотребнадзор, Росаккредитация, Минпромторг, ФСБ, Роскомнадзор (radio), labelling operator, Банк России, ФНС | Data; the number key generalised (section 4) |
| Citations | 144 `cite()` calls in 9 files; `check-law.ts`: 29 checks with rule and citation | Each rule re-cited to the Russian article | Data, guarded by `law-corpus.test.ts` |
| Tariff `kw-tariff.json` | 13,430 lines, 12-digit, rate, unit, agencies, prohibitions | ТН ВЭД ЕАЭС 10-digit with the ЕТТ ЕАЭС rates; marks derived from the lists | A new importer for the existing format (section 3) |
| Requirements `regulation/requirements.ts`, `lists.ts` | Per body: trigger, ask, stage, unmet, cite; 26 code lists | Per Russian body, from the EEC's lists and the technical regulations | Data in the same grammar |
| Checklist rules `catalog.ts` (`G-*`, `P-*`, `M-*`) | Kuwait's import documents | The documents under ТК ЕАЭС: contract, invoice, transport document, packing list, conformity, ДТС-1, payment | Data plus two document types (section 6) |
| Workflow `workflow/flows.ts` | 56 orders from `TRADE-FLOWS.md`, almost all international practice (Incoterms, UCP 600, URC 522) | The same orders, plus Russian steps added as new orders | Extension (section 7) |
| Declaration `filing.ts`, `wco.ts` | A sheet grouped as MicroClear asks it | The ДТ by its graphs (Решение Комиссии ТС № 257); export in the FCS's format | Mapping plus an exporter (section 8) |
| Posts `catalog.ts` (`POSTS`) | 7 Kuwaiti posts | The customs bodies' classifier, each post with its time zone | Data, after the profile's time zones |

What stays as it is: the file and its parties, the checks between documents, the reader's engine, the ledger, banks
under UCP 600, URC 522 and eUCP, eBLs, places on UN/LOCODE, the page models, accounts and roles.

## 3. The goods codes: ТН ВЭД ЕАЭС and the ЕТТ ЕАЭС

- **Source, checked from here:** the EEC publishes the tariff (ТН ВЭД ЕАЭС with the ЕТТ ЕАЭС rates, Решение Совета ЕЭК
  № 80 of 14.09.2021, on HS 2022) as one PDF per group, each re-issued as amended
  (`eec.eaeunion.org/comission/department/catr/ett/`). The text extracts cleanly with `pdftotext -layout`. Each line
  reads as the 10-digit code (`1101 00 110 1`), the dashes of its level, the description, the additional unit and the
  rate. Read from here on 22 November 2026, the 96 groups hold **13,167 ten-digit lines** (Kuwait's tariff: 13,430
  twelve-digit lines). A first pass reads 8,343 rates as ad valorem, 1,826 as duty-free, 1,105 as combined and 528 as
  specific; about 1,400 need a closer parse (the rate on a continuation line or behind a note).
- **Rates come in three forms**: ad valorem (%), specific (euro per kg, unit or litre) and combined ("…%, но не менее …
  евро за кг"). Kuwait's format already holds a specific duty as `rate: null` with the rule in `note`. A combined rate
  needs both, so the line gets a structured rate: `{ pct?, specific?: { eur, per }, min? }`. Notes to the tariff
  (temporary rates, tariff quotas) are kept with the instrument they come from, as Kuwait's `marked` keeps its marks.
- **What the line no longer carries:** agency numbers and prohibitions. These come from the lists (section 4) and are
  written onto the lines at build time, each mark citing its list.
- **Descriptions are Russian.** The goods search (`tariff.ts`: trade names, phrases, an Arabic stemmer) needs Russian
  tokens and trade names; the HS names in English stay available for foreign parties.
- **Refresh:** a builder on the pattern of `server/scripts/refresh-tariff.ts`, reading the EEC's group files and keeping
  the date each was issued (the file names carry it, for example `ru.11_2022_08.03.2026.pdf`). The FCS's own classifier
  (customs.gov.ru) didn't answer from here and has to be read from a Russian host.

## 4. The requirements: from the EEC's lists to the registry

**How a requirement fires in Russia.** A line is marked for a body because a list names its code. The trigger then
reads the mark as it does in Kuwait, joined where needed with the origin, the mode or the country. Each list goes into
`lists.ts` with the text that sets it, as the README for `regulation/` asks. A mark from an "из" code is a conditional
mark: the requirement fires as a condition on the file, naming what the body decides.

**The generalisation:** `Body.kgac?: number[]` becomes the deployment's agency code (one number per body or department,
as now). `BODY_BY_KGAC`, `DESKS`, `bodyOf`, `numbersOf` and `Org.agencies` keep their logic under a neutral name. It's a
rename across about 30 places, done with Kuwait's tests green (the profile refactor, step 1 of the handover guide).

| Kuwait body (role) | Russian counterpart | The list or act that marks the goods (to confirm) | What it asks |
|---|---|---|---|
| KGAC (customs) | ФТС России | ТК ЕАЭС; 289-ФЗ | The declaration, value, duty, release |
| — (no counterpart) | ЕЭК (sets the lists) | Решение Коллегии ЕЭК № 30 of 21.04.2015 (the single list of goods under prohibitions and restrictions) | Licences, permits, conclusions, by section of the list |
| PAFN (food) | Роспотребнадзор (СГР); food under ТР ТС 021/2011 and 022/2011 | Решение Комиссии ТС № 299 of 28.05.2010 (goods under sanitary control; section II: state registration) | СГР, or a conformity document under the technical regulation |
| PAAF, Animal Health (vet) | Россельхознадзор (ФГИС «Меркурий», «Аргус») | Решение Комиссии ТС № 317 of 18.06.2010 (goods under veterinary control) | Import permit where required; veterinary certificate; ВСД in «Меркурий»; control at the border post |
| PAAF, Plant Resources (phyto) | Россельхознадзор | Решение Комиссии ТС № 318 of 18.06.2010 (quarantine products); Решение Совета ЕЭК № 157 of 30.11.2016 (common phytosanitary requirements) | The exporting country's phytosanitary certificate; control at the border post |
| PAI (KUCAS conformity); GSO (G-mark) | Росаккредитация (the registry of conformity documents) | The EAEU technical regulations (ТР ТС / ТР ЕАЭС) and the EEC's list of goods declared with a conformity document | A certificate or declaration of conformity registered in the ФГИС; the ЕАС mark |
| CITRA (type approval) | Роскомнадзор / ФСБ | Решение № 30, the sections on radio-electronic equipment and on encryption | A licence or conclusion; the ФСБ notification for encryption |
| MOCI (import licence, Law 43/1964) | — (no general import licence) | — | Removed. The importer is a registered company, the contract is registered with its bank (section 7) |
| MOCI (vehicle age, Res. 59/2010) | — (no age bar); recycling fee and ЭПТС | 89-ФЗ, art. 24.1 (утилизационный сбор); the ЭПТС rules | Fee paid and electronic passport issued before the vehicle is registered |
| MOH, EPA, MOI and others | Минпромторг, Минздрав / Росздравнадзор, ФСТЭК and others | The sections of Решение № 30 that name them | As each section sets |
| — | The labelling operator («Честный знак», ЦРПТ) | The Government's decrees per product group | Marking codes before the goods cross; the codes in the declaration |

Kuwait's rules with no Russian ground go with their instruments: the import licence, halal certification as a legal
requirement, the boycott list, KUCAS and the G-mark, Gulf origin.

## 5. The legal knowledge base: what goes in, from where, in what form

**The first set**, enough to re-cite every rule the registry and the checks hold today:

| Instrument | What Sila cites it for | Source reachable from here |
|---|---|---|
| ТК ЕАЭС (Договор о Таможенном кодексе ЕАЭС, 11.04.2017, in force 01.01.2018) | Preliminary information (art. 11), customs value (ch. 5, art. 39 on the transaction value), the declaration and its documents (art. 104–108), release (art. 118), prohibitions and restrictions (art. 7), customs representatives | The EAEU legal portal (docs.eaeunion.org); Alta-Soft prints the consolidated text |
| 289-ФЗ of 03.08.2018 «О таможенном регулировании в РФ» | National procedure, payments and the single account (ЕЛС), the registers | Alta-Soft (full text, 817 article references on one page); the official portal (pravo.gov.ru) answered intermittently |
| Решение Совета ЕЭК № 80 of 14.09.2021 | The tariff | The EEC's tariff page (files per group) |
| Решение Коллегии ЕЭК № 30 of 21.04.2015 | Prohibitions and restrictions, by section | The EAEU legal portal |
| Решения Комиссии ТС № 299, 317, 318; Решение Совета ЕЭК № 157 | Sanitary, veterinary, phytosanitary control | The EAEU legal portal |
| The technical regulations in force (ТР ТС 004, 005, 007, 010, 017, 020, 021, 022 … and the ТР ЕАЭС) | Conformity: scope by code, certificate or declaration | The EAEU legal portal |
| Решение Комиссии ТС № 257 of 20.05.2010; № 378 of 20.09.2010 | The ДТ's graphs; the classifiers (document codes in graph 44, procedures, payments) | The EAEU legal portal |
| Решение Коллегии ЕЭК № 160 of 16.10.2018 | The customs value declaration (ДТС-1) | The EAEU legal portal |
| The EEC's decisions on preliminary information (road: № 56 of 17.04.2018; air: № 62 of 24.04.2018; rail and sea) | The pre-arrival step and its deadlines | The EAEU legal portal (`research/notes/15_ext_russia_market.md`) |
| 173-ФЗ of 10.12.2003; Инструкция Банка России № 181-И of 16.08.2017 | Currency control: the contract's registration and its unique number (УНК) | pravo.gov.ru; cbr.ru |
| 63-ФЗ of 06.04.2011; 152-ФЗ of 27.07.2006 | Signatures (УКЭП, МЧД); personal data held in Russia | pravo.gov.ru |
| Налоговый кодекс, гл. 21 (VAT on import); the customs fees decree | Import VAT (check the rate in force from 2026) and the fees for customs operations | pravo.gov.ru |

**Form.** The corpus format (`LawText`: provisions with `id`, `marker`, `chapter`, `text`) holds Russian texts as they
are. `source.lang` widens to `"ru"`. The builder's segmenter needs a Russian scheme: articles ("Статья 108."), their
points ("1.", "1)"), and for the EEC's decisions the annexes, whose tables are code lists rather than prose. Those
tables go to `lists.ts`, not into the article text.

**Official and consolidated.** Russian official publication (pravo.gov.ru, the EAEU portal) prints each act as adopted
and each amendment as its own act. The consolidated current text is a reference service: the ИПС on pravo.gov.ru, or
Consultant, Garant and Alta. The corpus already records `official: false` with a note for a secondary source (Kuwait's
texts come from a law office's site). Use the official text where it is current, the consolidated one where amendments
have to be applied, and record which. Check the commercial services' terms before storing their text.

**The regulation watcher** (`server/src/regulation/sources.ts`) points at the EEC's tariff page, the EAEU legal portal,
the FCS and the agencies' pages. The FCS didn't answer from here: like Kuwait's customs site, it has to be watched
from a host in Russia.

## 6. The checks between documents (`check-law.ts`)

- **Re-cited, logic unchanged:** weights, math, declared goods, Incoterms, place of entry, references, duplicates,
  issuer, validity, the credit, the transfer, the proforma, the seller's account, measures and conditions.
- **Changed:**
  - `hs`: 10 digits of ТН ВЭД ЕАЭС.
  - `origin`: the EAEU's rules of origin and the preference regimes (the certificate in the form the regime names).
  - `consignee` and `licence`: the importer's registration (ИНН, ОГРН, КПП) in place of an import licence.
- **Removed:** `vehicle-age`, `gmark`, `type-approval` (KUCAS and CITRA), and the PAFN- and MOH-specific checks. Each
  is replaced where Russia has a rule: the conformity document's registry number and scope against the goods, the
  veterinary certificate against the invoice.
- **New, from the new documents:**
  - The contract against the invoice: number and date, parties, currency, Incoterms, totals within the contract's sum.
  - The ДТС-1 against the invoice and the freight: the price paid, transport to the EAEU's border.
  - The conformity document: in force, registered, its holder and products cover the line.
  - The УНК: on the payment and the declaration where the contract is registered.

Each new check gets its rule and citation in `check-law.ts`, its fields in `doc-fields.ts`, and a walk.

## 7. The workflow, by extension

`flows.ts` already states every step as "this never happens before that", for the choices the file was opened with
(payment, collection, mode, bill, who books the carriage). The Russian steps go in the same way: new orders whose `when`
holds for the Russian deployment. The international orders (the deal, the four payment terms, the bills) don't change.

| New order | Does | After | Rule (to confirm) |
|---|---|---|---|
| Contract first | the seller's documents are asked | the foreign trade contract (with its specification) is on the file | ТК ЕАЭС art. 108; practice: the proforma becomes the contract's specification |
| Contract registered | any payment: an advance transfer, the credit's application, a collection's payment | the importer's bank registers the contract and gives its УНК, where the contract's sum reaches the threshold | 173-ФЗ; Инструкция 181-И |
| Labelling codes | the declaration is filed | marking codes are ordered and applied, for goods under labelling | The Government's decrees per product group |
| Conformity in the registry | the declaration is filed | the certificate or declaration is registered and in force | The technical regulation; the EEC's list of goods declared with a conformity document |
| Preliminary information | the goods arrive at the post | preliminary information is sent to customs, by the deadline for the mode | ТК ЕАЭС art. 11; the EEC's decisions per mode |
| Sila's pre-arrival check | the preliminary information is sent | the file's documents are in and checked | The plan's product (decision 5), not a legal step |
| Veterinary documents | release | the ВСД is issued in «Меркурий», and the border post's veterinary control is done | Решение № 317; Russian veterinary rules |
| Duty paid | release | the duties are paid or secured from the importer's single account | 289-ФЗ; ТК ЕАЭС |
| Release | the goods leave customs control | customs releases within its deadline from the declaration's registration | ТК ЕАЭС art. 118 |
| Vehicles | the vehicle is registered | the recycling fee is paid and the ЭПТС issued | 89-ФЗ art. 24.1 |
| After release (currency control) | the file closes for the bank | the importer gives its bank the supporting documents | Инструкция 181-И |

Each order cites its rule, as now. `docs/build/WORKFLOW-TABLE.md` is regenerated, and every new order gets a walk in
`server/test/journeys*.test.ts`. The parties' leads, notices and e-mails follow from `plan.ts` and the message catalogue,
so no screen is changed for the order itself.

## 8. The declaration (ДТ)

The sheet's groups map onto the ДТ's graphs (Решение Комиссии ТС № 257):

| Group | Graphs |
|---|---|
| `declaration` | 1 (declaration type and procedure, 40 for release for domestic consumption), 7, 54 |
| `parties` | 2 (sender), 8 (consignee), 9 (person responsible for financial settlement), 14 (declarant) |
| `transport` | 18, 21, 25, 26, 29 (customs office of entry), 30 (location of goods) |
| `goods` | 31 (description and packages), 33 (ТН ВЭД code), 34, 35 (gross), 38 (net), 41 (additional unit) |
| `value` | 11, 12, 20 (delivery terms), 22 (currency and invoice total), 23 (rate), 24, 42, 45 (customs value), 46, 47 (payments) |
| `documents` | 44 (documents, each by its code in the classifier of Решение № 378) |

Graph 44's document codes give the Russian counterpart of Kuwait's agency numbers: each requirement that asks for a
document names its code, so the declaration's documents fill from the checked file. The export is the FCS's electronic
format, filed through the declarant's account or the broker's certified software. Sila prepares; the customs
representative files and signs with its УКЭП. That's the same place Sila stands in Kuwait, where the broker keys the
sheet into MicroClear.

## 9. Risks and open points

- **Legal review:** every requirement and check needs a Russian customs lawyer's or broker's reading before it goes
  live. The registry's `basis` (text, list, service, secondary, practice) already records how sure each rule is.
- **Sources reachable only from Russia:** the FCS's site and classifiers. The watcher and the tariff refresh run from
  a Russian host (item 14 of the README).
- **Amendment pace:** the EEC amends the tariff group by group, several times a year. The builder keeps each group's
  date, and the watcher flags a newer file.
- **"Из" codes and the technical regulations' scopes** can't be settled from the code. They stay conditions for the
  deciding body, which keeps "decisions stay with whoever owns them".
- **Personal data:** the internal demo holds none (it runs in the browser on fictional data). The backend with real
  parties needs Russian hosting under 152-ФЗ before any Russian company's data enters it.
- **The 2026 changes:** the VAT rate on imports, the electronic transport documents law (the plan cites 140-ФЗ; confirm
  the act and its dates), and the mandatory preliminary notice by road from 1 April 2026. Each is checked against the
  act in force.

## 10. Order of work and size

1. **The profile and the generalisations, Kuwait unchanged:** `HOME` as configuration, the agency code renamed, the
   language slot (decision 1), the rate structure in the tariff format. Every test stays green. *Medium; code only.*
2. **The tariff importer:** ТН ВЭД ЕАЭС and the ЕТТ ЕАЭС from the EEC's files: 96 groups, 13,167 lines, the three forms of rate. *Medium; data.*
3. **The corpus, first set** (section 5): the Russian segmenter and the texts. *Large; data and review.*
4. **The lists and the marks:** Решение № 30, № 299, № 317, № 318, the technical regulations' scopes. The tariff's
   lines get their marks. *Large; data and review.*
5. **The requirements, checks and checklist:** re-cited and rewritten for the Russian bodies; the contract and ДТС-1 as
   document types. *Large.*
6. **The workflow orders and their walks** (section 7). *Medium.*
7. **The declaration mapping and the export** (section 8). *Medium.*

Steps 2 to 4 can run side by side once step 1 is in; the corpus test and the registry test tell each step what's still
missing.
