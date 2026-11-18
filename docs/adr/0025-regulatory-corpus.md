# 0025 · Sila holds the law it applies, article by article, and every rule cites the articles it rests on

**Context.** Sila's rules tell an importer which documents a file needs, tell an agency what the law has it do with a
consignment, and tell customs what a duty-free claim needs. They were written as text in code, with the regulation named
in a phrase ("Resolution 6/2023, Art. 34"), which the owner read as Sila's own judgement: a plan that "may" sample, a
test list without its legal basis, an origin finding that read as if someone had written it. A rule that names its law
should be checkable against that law, and should change when the law does.

**Decision.**
- **A corpus of texts.** `scripts/law/build.py` reads each instrument from its publisher (`scripts/law/sources.json`):
  Kuwait's laws, decree-laws and ministerial resolutions, the GCC laws in force in Kuwait, the agencies' regulations and
  lists. It splits each into its articles (`scripts/law/segment.py`: ids "6", "D2" for the issuing decree's, "R12" for
  the executive regulation's) and writes `web/public/law/<id>.json`: every provision verbatim, where and when it was read,
  and the source's fingerprint. Arabic is the authentic text; a translation is merged by article only where its
  numbering matches. An article the publisher prints with no text is kept and marked blank.
- **A registry.** `web/src/lib/sila/law.ts` lists the bodies that take part in an import (KGAC's numbers for each in the
  tariff, its role, its systems) and every instrument a rule cites: held in full or in part, or cited only (a GCC
  standard GSO sells, a page that answers only from Kuwait, a law not yet obtained), with where its text comes from.
- **Rules cite, not paraphrase.** A rule's basis is a `Cite[]`: instrument, article, and item where it rests on one
  ("2.12" is Art. 2, item 12). Its words are made from the registry (`citeText`), and a screen opens the articles
  themselves (`Cites`, `LawView`). The requirement graph (`requirements.ts`) says, for every agency the tariff names,
  what triggers it, what it asks, when, and what follows when it isn't met, each with its articles. The agencies' plans
  (`agency.ts`), the lab tests (`conformity.ts`) and the duty-free origin (`engine.ts`) are built from the same.
- **Where the law leaves a choice, Sila says whose it is.** Sila never presents a choice the law gives an officer as its
  own suggestion: a plan the law fixes says "required by"; one it leaves open says on what condition the other applies
  and who decides (PAFN's risk programme in its own system, Art. 32 and 35; PAI's risk assessment system, KUCAS §3).
  A threshold the law doesn't set is not invented.
- **Held together by a test.** `server/test/law-corpus.test.ts` fails when a rule cites an instrument Sila doesn't list,
  or an article its text doesn't have; when an instrument Sila holds has no file or source; or when an agency in the
  tariff has no body or no requirement.
- **Watched.** The regulation watcher (ADR 0016) reads every instrument's source where the corpus read it: a page
  between the publisher's share bars, a PDF by its bytes. A change reaches Sila's reviewer with the requirements that
  cite it; the corpus is rebuilt and the rules reviewed.

**Costs.** Most texts come from a law office's publication of the Official Gazette, not from the Gazette itself; the
note on each says so. GCC standards are cited by number and edition only. Some sources answer only from Kuwait. The
English shown for an Arabic text is only what an aligned translation gives; otherwise the Arabic shows.
