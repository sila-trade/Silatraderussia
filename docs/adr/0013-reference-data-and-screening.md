# 0013 · Public reference data is fetched from its publisher, kept, and used only by fixed rules

**Context.** Three checks need data Sila doesn't make: sanctions screening of the companies and signatories that trade
on Sila, the registry check on a foreign company, and the valuation benchmark that points customs at
a value worth a look (research/22). The demo carries small tables for its own scenario; the real product must use the
publishers' own data, current, and never present anything it did not fetch or a person did not record.

**Decision.**
- **Sanctions lists.** The UN Security Council consolidated list, the EU consolidated financial sanctions list and the
  US Treasury SDN list are fetched from each body every `SCREENING_EVERY_HOURS` (or from `SANCTIONS_MIRROR`, an
  in-country copy), parsed element by element, and kept with their publication date and hash. A list that fails to
  fetch, or suddenly lists less than half of what it did, keeps its last good version and shows Sila's admin why.
  Weak and low-quality aliases are left out, as the lists advise.
- **Screening.** Every trading company, brokerage, carrier and bank on Sila, and the people with admin rights who act
  for them, are screened: when they arrive or change their name, and everyone again whenever a list changes. Matching
  is a fixed rule checked word by word, never a model and never a score (folded letters, legal forms and particles set
  aside; two words match when they are the same word or the same name in another spelling, its transliteration
  skeleton; no near spellings; a company needs every distinctive word of the shorter name matched and no other on the
  longer, or one other where two or more matched, a person every word of the shorter name and the longer at most half as long again). Each match
  carries the words that matched and how, and those left over, for the reviewer to read. A possible match is raised once per company or person and listed entry, through a system
  command (`screened`): on the evidence of a company waiting for verification, or as a "sanctions" alert that holds the
  company until Sila's reviewer clears or confirms it with a signature. Nothing is decided by screening itself.
- **Registry check.** Sila's reviewer looks a company up in the Global LEI register (GLEIF) and records the record they
  matched (the registration authority, the company's number there, the LEI) as where the registry check was made.
- **Registry watch** (5 Oct 2026; removed 8 December 2026 with migration `0045_registry_watch_dropped.sql`: GLEIF is
  read only for companies abroad, by the reviewer, and `REGISTRY_WATCH` is gone. What follows is the record of what it
  did). A company whose registry check rests on its LEI is read again at GLEIF daily
  (`REGISTRY_WATCH`, `REGISTRY_WATCH_EVERY_HOURS`); the first read is the baseline. What the reviewer relied on (legal
  name, legal address, registration authority and number, entity status, LEI status) is compared field by field; a
  change goes through a system command (`registryChanged`) as a "registry" alert that holds the registry check until
  a reviewer clears it or suspends the company. A read that fails keeps the last good record, is noted, shows on the
  job monitor and is tried again after six hours. A registry check made on another source (a national registry's
  extract the reviewer read) isn't watched: no public register answers for it.
- **Valuation benchmarks.** For each product (HS 6) and origin on Sila's goods lines, the exporting countries'
  exports to Russia from UN Comtrade's public data (each reporting its own, FOB): per kilo, and per item or square
  metre where the reporter counts them, from years whose quantities it reported rather than estimated, the lower of the
  two most recent. Fetched a
  few at a time within Comtrade's public rate limit and refreshed twice a year. Screens get the benchmarks for the
  goods lines in view; the valuation rule compares with them only. The demo keeps its own table.
- **The ТН ВЭД ЕАЭС tariff.** The file the rules read (`web/public/data/ru-tariff.json`, from the EEC's tariff files
  and the conformity lists, each with its retrieval date) is also the active version in `ref_tariff_versions`, by its SHA-256:
  the server imports it when it starts, so the look-ups, the version Sila's staff see and the rules always agree. A new
  file is a new version; the old ones stay. `npm run ref:tariff` refreshes the file from its publishers and says what
  changed (`scripts/tariff/ru`).
- **Document rules.** Russia's and the EAEU's import procedures as the checklists apply them (`RULES` in `web/src/lib/sila/catalog.ts`,
  each with its source) are published into the database by the server when it starts, whenever the database doesn't
  hold this release's: a new rule is added, a changed one takes the release's conditions and wording, a retired one is
  turned off, through the rules' own action (`publishRules`), so the change is audited as Sila and in the ledger.
  Whether a rule is on stays Sila admin's choice, and the rules Sila's staff added stay. A new rule waits at a post
  whose head signed before it for the next signature; production starts with no post's rules signed.
- **Exchange rates.** The Bank of Russia's daily table (roubles per unit of each currency it sets a rate for), read
  once a day from cbr.ru and kept by day in `ref_fx_rates`. The latest day's is what duty
  estimates and the valuation checks convert with, on the server and, through each viewer's state, in the browser;
  until the first fetch they use round figures. The customs system computes the duty that is paid; Sila's is an estimate.
- **Countries.** Every country in ISO 3166-1 (249), with English and Russian names from the Unicode CLDR, generated
  from the published list by `server/scripts/countries.mjs`.
- What the screens say comes from this data: when a company was screened and against which lists, when each list was
  published and checked, when a company's LEI record was last read again. The real product makes no claim the demo
  makes for its scenario.

**Costs.** Name screening without dates of birth or identifiers raises false matches on common names; that is the
reviewer's work, and each match is raised only once. The lists and benchmarks come from public endpoints that can be
slow, change format or rate-limit; each failure is visible, and the last good data stays in use. Holding the lists for
screening costs about 35 MB of memory while a screening runs; the index is let go after a quarter of an hour idle.
