# The corpus, Kuwait's and Russia's

Each instrument of Kuwait's corpus (`web/src/lib/sila/law.ts`), the Russian or EAEU act that does the same work in a
Russian import, and what Sila now holds of it. The Russian and EAEU instruments are registered in
`web/src/lib/sila/law-ru.ts`. Their texts are built into `web/public/law/<id>.json` by `scripts/law/build.py`, from
the entries `scripts/law/ru_sources.py` writes into `scripts/law/sources.json`.

Read with `docs/russia/LEGAL-BASE-EVALUATION.md` (what replacing the base takes). A Kuwaiti instrument leaves the corpus
only once no rule cites it: the rules are re-cited to the Russian acts in the requirements step, not here.

## What Sila holds

- **Every text from its official source, and none from a commercial publisher** (the owner, 23 November 2026;
  `scripts/law/official.py`; the corpus test fails a text or a link from any other):
  - **Russia's acts** (the codes, federal laws, the President's and the Government's acts): the official internet
    portal of legal information, pravo.gov.ru, in the wording in force, from its service of texts with their amendments
    (actual.pravo.gov.ru). Where the portal marks the wording as the act's official publication, the file says so
    (`wordingOfficial: true`); otherwise it is the portal's own consolidation of the act with its amendments.
  - **The EAEU's acts** (the Treaty, the Customs Code, the Commission's and the Customs Union Commission's
    decisions): the EAEU's legal portal, docs.eaeunion.org, each act's official files in Russian (Word, PDF with its
    text layer, HTML, and the Word zip the portal gives where its PDF is a scan), with the acts the portal lists as
    amending it. Where the portal republishes an act in a later wording, the latest is read.
  - **The technical regulations**: the Eurasian Economic Commission's page for each, eec.eaeunion.org, the text the
    Commission publishes ("Текст").
  - **Where the only official text is a scan** (Minselkhoz Order 862, Minpromtorg Order 2701, the free trade
    agreements with Vietnam and Serbia as published, the EAEU's agreements on labelling and on medical devices), Sila
    holds the official link and no text: a text recognised from a scan is not the official text.
- **5 instruments cited as references:**
  - Instruction 181-И;
  - the EAEU tariff (held as data, see the evaluation);
  - Kuwait's own reference-only conventions (CMR and СМГС added);
  - the ICC rules.
- **How provisions are numbered** (`scripts/law/segment_ru.py`):
  - Articles: «Статья 108» is `108`, «Статья 24.1» is `24-1`.
  - The issuing act's points: a decision's own points, or the articles of the treaty that puts a code in force, are
    `D1`, `D2`…
  - Annex points: `A8-34` (annex 8, point 34), `A8-2-16` (point 2.16), and an annex to an annex `A8_1-5`.
  - On screen they read «ст. 24.1», «п. 3 решения», «приложение 8, п. 34» (`articleName`).

## Kuwait → Russia, instrument by instrument

Legend: **full** — every article held; **part** — the articles Sila cites; **ref** — named, no text. "—" means
Russia has no counterpart, because no such rule exists there.

### Customs, the tariff, origin, the right to import

| Kuwait | Russia / EAEU | Held |
|---|---|---|
| GCC Common Customs Law (`gcc-ccl`) | ТК ЕАЭС (`eaeu-customs-code`), 465 articles; 289-ФЗ on customs regulation in Russia (`ru-fz-289-2018`) | full, full |
| GCC Unified Economic Agreement 1981, Economic Agreement 2001 | Договор о ЕАЭС (`eaeu-treaty`), with its protocols on the tariff (annex 6), non-tariff measures (7), safeguard and anti-dumping measures (8), technical regulation (9) | full |
| Kuwait's tariff (`kw-tariff`), Customs Instruction 57/2024 | ТН ВЭД ЕАЭС and ЕТТ ЕАЭС (`eaeu-tariff`, data); Решение Совета ЕЭК № 80 (`eec-80-2021`) | ref (data), full |
| HS 2022 (`wco-hs-2022`) | the same convention: ТН ВЭД ЕАЭС is built on HS 2022 | ref |
| Import Law 43/1964 (import licence) | — no general import licence. Foreign trade: 164-ФЗ (`ru-fz-164-2003`); licensing by the EEC's list (`eec-30-2015`) | full |
| Boycott Law 21/1964 | the food embargo on named countries: Government Decree 778 (`ru-pp-778-2014`) | full |
| Cabinet Resolution 73/2015 (single window) | ТК ЕАЭС art. 10 (electronic interaction), 318 (customs and the other control bodies) | in `eaeu-customs-code` |
| Customs Instruction 24/2026 (pre-clearance by land) | preliminary information: ТК ЕАЭС art. 11; Решения Коллегии ЕЭК № 56 (road, `eec-56-2018`), № 62 (air, `eec-62-2018`) | full |
| Customs Instruction 104/2017 (duty transfers between GCC states) | the Protocol on crediting and distributing import duties (Treaty, annex 5) | in `eaeu-treaty` |
| Customs Instructions 24/2024 (attestation), 11/2024 (KCCI signature) | — no consular attestation of commercial documents; signatures by 63-ФЗ (`ru-fz-63-2011`) | full |
| Customs Instruction 43/2024 (certificates of origin) | origin: ТК ЕАЭС ch. 4; non-preferential rules, Решение Совета ЕЭК № 49 (`eec-49-2018`); preferential rules, № 60 (`eec-60-2018`) | full |
| GAFTA rules of origin | the EAEU's preferential rules (`eec-60-2018`) and the free trade agreements' own | full |
| Customs Instructions 16/2025, 25/2025, 22/2025, 41/2023, 64/2025 (anti-dumping) | the Protocol on safeguard, anti-dumping and countervailing measures (Treaty, annex 8); each measure is a Решение Коллегии ЕЭК | in `eaeu-treaty` |
| Customs Instructions 41/2024 (rebar duty), 101/2022 (nicotine duty) | rates are set in the ЕТТ ЕАЭС by the EEC's decisions | ref (data) |
| Customs Instruction 1/2025, 69/2022 (chemicals) | ТР ЕАЭС 041/2017 on chemical products (`tr-eaeu-041`); Решение № 30, the sections on toxic substances and precursors | full |
| Customs Instruction 12/2008 (POPs), Stockholm Convention | Решение № 30, the section on persistent organic pollutants; the same convention | full |
| the customs declaration (GCC form) | the ДТ, its form and how it is filled in: Решение КТС № 257 (`cu-257-2010`); the classifiers, № 378 (`cu-378-2010`); the customs value declaration, Решение Коллегии ЕЭК № 160 (`eec-160-2018`) | full |
| customs fees | Government Decree 342 (`ru-pp-342-2020`) | full |
| customs offences | КоАП ch. 16 (`ru-koap-16`) | part |

### Commerce, companies, money, signatures

| Kuwait | Russia | Held |
|---|---|---|
| Commercial Code (Decree-Law 68/1980) | Civil Code: sale and supply, carriage and forwarding, settlements by credit and collection, agency (`ru-gk-2`); contracts and guarantees (`ru-gk-1`) | part |
| Maritime Commercial Law (Decree-Law 28/1980), Hague Rules | Merchant Shipping Code: carriage of goods and the bill of lading, shipping agency (`ru-ktm`) | part |
| Commercial Agencies Law 13/2016 | Civil Code ch. 49, 51, 52 (agency, commission, agency contracts) (`ru-gk-2`) | part |
| Anti-Fraud Law 62/2007, Consumer Protection Law 39/2014 | Consumer Protection Law 2300-1 (`ru-law-2300-1`) | full |
| Companies Law 1/2016 | state registration of legal entities, the ЕГРЮЛ: 129-ФЗ (`ru-fz-129-2001`) | full |
| Law 32/1968 (Central Bank of Kuwait) | 86-ФЗ on the Bank of Russia (`ru-fz-86-2002`); currency control, 173-ФЗ (`ru-fz-173-2003`) and Instruction 181-И (`ru-cbr-181i`) | full, full, ref |
| CBK e-payment instructions 2023 | the national payment system: 161-ФЗ (`ru-fz-161-2011`) | full |
| AML Law 106/2013, MOCI 4/2023 (beneficial owner), MOCI 139/2021 | 115-ФЗ (`ru-fz-115-2001`) | full |
| Electronic Transactions Law 20/2014 | electronic signatures, 63-ФЗ (`ru-fz-63-2011`); information, 149-ФЗ (`ru-fz-149-2006`); personal data, 152-ФЗ (`ru-fz-152-2006`) | full |
| KPA shipping agents | Merchant Shipping Code, shipping agency (`ru-ktm`) | part |
| UCP 600, URC 522, Incoterms 2020, UNCITRAL MLETR, DCSA | the same (international); the Civil Code on credits and collections | ref |
| — | road carriage: CMR (`cmr-1956`); the Road Transport Charter and its waybill, 259-ФЗ (`ru-fz-259-2007`); rail: СМГС (`smgs`) | ref, full, ref |

### Food, animals and plants

| Kuwait | Russia / EAEU | Held |
|---|---|---|
| PAFN Law 112/2013, Imported Food Regulation (Resolution 6/2023), PAFN's arrival documents | food safety: 29-ФЗ (`ru-fz-29-2000`); ТР ТС 021/2011 (`tr-ts-021`), 022/2011 labelling (`tr-ts-022`), 033/2013 milk (`tr-ts-033`), 034/2013 meat (`tr-ts-034`); sanitary control at the border and state registration, Решение КТС № 299 (`cu-299-2010`); 52-ФЗ (`ru-fz-52-1999`) | full |
| PAFN halal guide | — halal certification is voluntary in Russia | — |
| PAAF Law 94/1983, GCC Veterinary Quarantine Law, Decree 151/2015 | Veterinary Law 4979-1 (`ru-law-4979-1`); veterinary control in the EAEU, Решение КТС № 317 (`cu-317-2010`) | full |
| GCC Agricultural Quarantine Law | 206-ФЗ on plant quarantine (`ru-fz-206-2014`); Решение КТС № 318 (`cu-318-2010`); Решение Совета ЕЭК № 157 (`eec-157-2016`) | full |
| GCC Pesticides Law, MOH pesticide licence | 109-ФЗ (`ru-fz-109-1997`) | full |
| GCC Animal Welfare Law | 498-ФЗ (`ru-fz-498-2018`) | full |

### Conformity and regulated products

| Kuwait | Russia / EAEU | Held |
|---|---|---|
| Industry Law 56/1996, GCC Unified Industrial Regulation | 488-ФЗ on industrial policy (`ru-fz-488-2014`) | full |
| KUCAS guidelines, PAI's conformity list, Tabeq (temporary release) | 184-ФЗ (`ru-fz-184-2002`); the Treaty's Protocol on technical regulation (annex 9); the single list of products under mandatory conformity assessment, Решение КТС № 620 (`cu-620-2011`); the standard schemes, Решение Совета ЕЭК № 44 (`eec-44-2018`); how such products are imported, Решение Совета ЕЭК № 130 (`eec-130-2021`) | full |
| Gulf technical regulation on low-voltage equipment (G-mark) | ТР ТС 004/2011 (`tr-ts-004`), 020/2011 EMC (`tr-ts-020`), ТР ЕАЭС 037/2016 RoHS (`tr-eaeu-037`) | full |
| — (Kuwait regulates these through PAI's list) | ТР ТС 005 packaging, 007 children's products, 008 toys, 009 cosmetics, 010 machinery, 017 light industry, 018 vehicles (`tr-ts-005` … `tr-ts-018`) | full |
| Fire Force Law 13/2020 | 69-ФЗ (`ru-fz-69-1994`); ТР ЕАЭС 043/2017 (`tr-eaeu-043`) | full |
| MOCI Resolution 59/2010 (vehicle age), 76/2022 (exhausts) | no age bar; ТР ТС 018/2011 (`tr-ts-018`); the recycling fee, 89-ФЗ art. 24.1 (`ru-fz-89-1998`) | full |
| Ministerial Decree 26/1995 (asbestos ban) | — Russia does not ban chrysotile; ТР ЕАЭС 041/2017 on chemical products | full |

### Health, tobacco, alcohol

| Kuwait | Russia | Held |
|---|---|---|
| MOH 211/2022, 340/2025 (medical products), MOH radiation licence | medicines, 61-ФЗ (`ru-fz-61-2010`); medical devices, 323-ФЗ art. 38 (`ru-fz-323-2011`); radiation sources, Решение № 30's section | full |
| MOH 344/2025 (cosmetics registration) | ТР ТС 009/2011 (`tr-ts-009`) | full |
| Law 15/1995 (smoking), MOH 237/2026 (tobacco registration) | 15-ФЗ (`ru-fz-15-2013`); ТР ТС 035/2014 (`tr-ts-035`) | full, part |
| — | alcohol: 171-ФЗ (`ru-fz-171-1995`) | full |
| — | labelling with identification means: Government Decree 515 (`ru-pp-515-2019`) | full |

### Environment, communications, weapons, culture, media, aviation, precious metals

| Kuwait | Russia / EAEU | Held |
|---|---|---|
| Environment Law 42/2014, EPA Law 21/1995, EPA 9/2022, EPA chemical release | 7-ФЗ (`ru-fz-7-2002`); 89-ФЗ on waste (`ru-fz-89-1998`); Решение № 30's sections on wastes and ozone-depleting substances | full |
| Rotterdam, CITES | the same conventions; Решение № 30's section on CITES species | ref |
| CITRA Law 37/2014, its regulations, Type Approval Regulation 153/2021 | communications, 126-ФЗ (`ru-fz-126-2003`); Решение № 30's sections on radio-electronic equipment and encryption | full |
| Weapons Decree-Law 13/1991, Law 4/2005, MOI fireworks | 150-ФЗ (`ru-fz-150-1996`); Решение № 30's section on civilian weapons | full |
| Antiquities Law (Amiri Decree 11/1960) | Cultural Property Law 4804-1 (`ru-law-4804-1`) | full |
| Precious metals: MOCI 165/2019, Decree-Law 23/1980 | 41-ФЗ (`ru-fz-41-1998`); assay and hallmarking by the Federal Assay Chamber | full |
| Media Law 102/2026, MOINFO 62/2023 (printed matter) | — no import censorship of printed matter; Решение № 30 restricts information carriers only in its own sections | — |
| Drones Decree-Law 89/2026 | the Air Code's rules on unmanned aircraft; not yet in the corpus | — |

## The bodies

The 25 Russian and EAEU bodies are listed in `law-ru.ts`, each with its role and the systems it decides in:

- **The EAEU:** the Union, the Eurasian Economic Commission and its predecessor, the Customs Union Commission.
- **Customs, tax, money and the government:** ФТС, ФНС, the Bank of Russia, the Government.
- **Agencies that control goods:**
  - Россельхознадзор (ФГИС «Меркурий», «Аргус») and Роспотребнадзор;
  - Росаккредитация and Росстандарт;
  - Минпромторг, Минздрав and Росздравнадзор;
  - Роскомнадзор and Минцифры, Росгвардия;
  - Росприроднадзор, Росалкогольтабакконтроль;
  - the Federal Assay Chamber, МЧС, Минтранс, Минкультуры.
- **Other:** Росфинмониторинг, and the labelling operator («Честный знак»).

Their customs-code numbers (Kuwait's tariff marks agencies by number) are added when the tariff is replaced: the EAEU
tariff marks no agencies, and the evaluation explains how its marks come from the EEC's lists.

## Rebuilding

```sh
python3 scripts/law/ru_sources.py                 # the Russian entries into sources.json
python3 scripts/law/build.py --cache DIR eaeu-customs-code ru-fz-289-2018 …   # or no ids for all
```

pravo.gov.ru's data service listens on port 8000 and answers from Russia; outside Russia the builder reaches it as a
tunnel through the HTTPS proxy where one is set. The EAEU's sites drop some connections; the builder tries again, and
`--cache` keeps what it has read. The EAEU's old Word files (.doc) are converted by LibreOffice (`soffice`), and PDFs
read with `pdftotext` (poppler).
