# 0025 · Sila holds the law it applies, article by article, and every rule cites the articles it rests on

**Context.** Sila's rules tell an importer which documents a file needs, tell an agency what the law has it do with a
consignment, and tell customs what a duty-free claim needs. They were written as text in code, with the regulation named
in a phrase ("Resolution 6/2023, Art. 34"), which the owner read as Sila's own judgement: a plan that "may" sample, a
test list without its legal basis, an origin finding that read as if someone had written it. A rule that names its law
should be checkable against that law, and should change when the law does.

**Decision.**
- **A corpus of texts.** `scripts/law/build.py` reads each instrument from its official source
  (`scripts/law/sources.json`): Russia's laws, codes and decrees in the wording in force (pravo.gov.ru), the EAEU's
  treaty, its Customs Code and the Commission's decisions (the EAEU's legal portal), the technical regulations (the
  Commission's pages), and a Russian act the portal's data service doesn't carry (a ministry's registered order, a
  treaty in force for Russia) as the portal's publication service published it (publication.pravo.gov.ru). Besides
  them, from the files their own publishers keep: the Commission's lists in force as it publishes them on its site
  with every amendment made (the veterinary, quarantine and sanitary lists, Decision 30's sections: the tariff's marks
  are read from these), the Bank of Russia's acts (cbr.ru), the CIS's agreements in force from its Unified Register
  (cis.minsk.by), and a convention's text at its depositary or secretariat (the UN Secretary-General's certified copies:
  TIR in its authentic Russian, CMR in English, the only language it is authentic in with French; the World Customs
  Organization's Istanbul and ATA conventions, in English; the Basel, Stockholm and Rotterdam secretariats; OSJD for
  SMGS); and the Union's free trade agreements as Russia officially published them (Vietnam's Russian text, Serbia's
  official Russian translation) or, where it has not, as the Commission publishes the authentic text (Iran's, in
  English). A certified copy in several languages is read for the span of pages in the language held (`pages`), a page
  set in two columns in the columns' order (`columns`). An EAEU act the legal portal holds as adopted lists the acts that amend it, each read
  from the portal into `web/public/law/amendments/`, linked by what its operative clause says it amends ("Внести в
  Решение …"). A file published only as a scan is read by OCR (tesseract, Russian) and its record says so (`ocr: true`). It splits each into its articles (`scripts/law/segment_ru.py`: ids "108", "D3" for a decision's
  own points, "A4-17" for an annex's) and writes `web/public/law/<id>.json`: every provision verbatim, where and when it
  was read, the wording read, and the source's fingerprint. A test refuses any text from another source. An article the
  publisher prints with no text is kept and marked blank.
- **A registry.** `web/src/lib/sila/law.ts` lists the bodies that take part in an import (the measures' marks
  in the tariff, its role, its systems) and every instrument a rule cites: held in full or in part, or cited only (a
  standard its publisher sells, an act officially published only as a scan, a page that answers only from Russia), with
  where its text comes from.
- **Rules cite, not paraphrase.** A rule's basis is a `Cite[]`: instrument, article, and item where it rests on one
  ("2.12" is Art. 2, item 12). Its words are made from the registry (`citeText`), and a screen opens the articles
  themselves (`Cites`, `LawView`). The requirement graph (`requirements.ts`) says, for every agency the tariff names,
  what triggers it, what it asks, when, and what follows when it isn't met, each with its articles. The agencies' plans
  (`agency.ts`), the lab tests (`conformity.ts`) and the duty-free origin (`engine.ts`) are built from the same.
- **Where the law leaves a choice, Sila says whose it is.** Sila never presents a choice the law gives an officer as its
  own suggestion: a plan the law fixes says "required by"; one it leaves open says on what condition the other applies
  and who decides (Rosselkhoznadzor's risk-based control in its own system, Decision 317; customs' risk management, ТК ЕАЭС ст. 378).
  A threshold the law doesn't set is not invented.
- **Held together by a test.** `server/test/law-corpus.test.ts` fails when a rule cites an instrument Sila doesn't list,
  or an article its text doesn't have; when an instrument Sila holds has no file or source; or when an agency in the
  tariff has no body or no requirement.
- **Watched.** The regulation watcher (ADR 0016) reads every instrument's source where the corpus read it: a page
  between the publisher's share bars, a PDF by its bytes. A change reaches Sila's reviewer with the requirements that
  cite it; the corpus is rebuilt and the rules reviewed.

**Costs.** The EAEU's acts are held as the portal publishes them, as adopted, with the acts it lists as amending them;
a list Sila's data reads (the tariff preferences' list, the user countries, the conformity lists) is read with its
amending acts applied as they read (`scripts/tariff/ru/preferences.py`, `conformity_eec.py`). A scan read by OCR may
misread a figure: the record names it so. Standards are cited by number and edition only. Some
sources answer only from Russia.
