# Wording architecture

How Sila says things, in English and Arabic, so that a wording defect is fixed once for its whole class and stays fixed
(the owner, 15 November: "we architecturally should be able to produce stable wordings").

## Why the defects kept coming

Seven rounds of runs each found new wording defects: a document named three ways on one file, "7 documents" over the
five a viewer holds, a date moved with no word of what it was, a capital in the middle of a sentence, a number on the
wrong side of an Arabic line. Each was fixed where it showed, and the next run found the same defect in a sentence
written beside it. The causes are structural:

- **Sentences are composed by hand.** The rules core holds about 9,400 bilingual texts, about 3,250 of them templates
  that splice names, counts and dates into English and Arabic separately (`b(\`Save ${name.en}\`, \`احفظوا ${name.ar}\`)`).
  Each template decides for itself how a document is named, how a count agrees, where a capital goes and how Latin
  sits inside Arabic. 313 template lines type a document's name themselves.
- **Text is stored as data.** A notice, a check, an audit entry and a ledger event keep the finished sentence. A
  fix to the wording never reaches what was already written, and a test can only compare whole sentences.
- **Tests read sentences, not facts.** A walk can tell that a notice changed, not whether it says the right thing.

## What professional systems do

- **One message catalogue with stable ids** (ICU MessageFormat in Android, iOS, Java and formatjs; Mozilla Fluent):
  every sentence is written once per language, with named placeholders; code passes an id and values, never text.
- **CLDR plural rules**: Arabic has six count forms (zero, one, two, few, many, other); the catalogue writes each, and
  the platform picks by number (`Intl.PluralRules`).
- **Typed placeholders**: a placeholder is a document, a company, a date, a count, never a pre-made string, so the
  name, the date format and the direction marks come from one function each.
- **Events store codes and parameters, not prose** (Stripe events, GitHub's audit log): the record says what
  happened; each reader gets it in their language at read time. Evidence (what was e-mailed, what was signed or
  hashed) keeps the text it was given, with its code beside it.
- **Decisions apart from words**: the rule returns structure (who acts, what is missing); a view turns it into
  words.
- **Catalogue checks in the build**: both languages parse, carry the same placeholders, and cover every plural
  form; concatenation is linted; screenshots compared per locale.

## Decisions

1. **One catalogue**, `web/src/lib/sila/msg-catalogue.ts`. Each entry: an id, the English, the Arabic, the kind of
   each placeholder, and a note where the choice needs one. The syntax is standard ICU MessageFormat: `{name}`,
   `{n, plural, …}` with CLDR categories and `#`, `{x, select, …}`, quoting by apostrophe as ICU does (a lone `'`
   in "isn't" is a letter). The catalogue is the source; `docs/build/MESSAGES.md` (what each party is told, read off
   the walks) stays as the walks' check of it.
2. **The formatter is in the rules core** (`msg-format.ts`), written for the subset above on `Intl.PluralRules`. The
   core may import no package (ADR 0001, 0008; `check-core-boundary.mjs`; the server's image carries `web/src/lib`
   only), so formatjs is not used; because the syntax is standard, the catalogue moves unchanged to formatjs, ICU4J
   or a translation tool if it ever needs to.
3. **Typed references** (`msg.ts`). A placeholder's value is one of:
   `doc` (a document on the file: its name as the file names it, `docNamed`), `docType` (`docOn`), `org` (a company:
   its name, or "you" to the company reading), `person`, `date` (a day, `fmtDate`), `n` (a count), `code` (a number
   or reference: kept apart from Arabic text by direction marks), `msg` (another catalogue message), `list` (of any
   of these, joined as each language joins), `text` (words a person typed, or not yet migrated: counted). Each kind
   renders in one function, so a defect in how documents are named, how dates read or how Latin sits in Arabic is
   fixed for every sentence at once. English case follows position: a document's name opens a sentence with its
   capital and is lower case inside one (proper names, bodies and abbreviations keep theirs, `lowerFirst`). Arabic's
   joins (`لـال` → `لل`) and the stop after a name ending in one are tidied once, after formatting.
4. **Facts are stored, words are drawn when read.** A notice keeps its message and values (`say`) beside the text;
   screens draw the words from `say` for the reader. E-mails, the ledger and the audit trail are evidence: they keep
   the text as it was sent, signed or hashed, and carry the message beside it. Checks are worked out afresh at every
   change, so theirs come from the catalogue as they are made.
5. **Decisions return structure.** Rules say who acts and on what (the plan's lead already does:
   `{ kind: "message", org }`); the words for it are a catalogue entry.
6. **Checks.**
   - Catalogue contract tests (`server/test/msg-catalogue.test.ts`): every entry parses in both languages; English
     and Arabic use the same placeholders, each declared with its kind; every count has the forms its language needs
     (Arabic: one, two, few, many, other, and zero or `=0`); no doubled spaces or stops; no document named in words
     where the entry takes it as a placeholder.
   - Formatter tests: Arabic counts at 0, 1, 2, 3, 10, 11, 99, 100, 101, 102; select, nesting, quoting; direction
     marks.
   - A ratchet (`check-wording.mjs`, `docs/build/wording-baseline.json`): the core's hand-composed templates may only
     fall in number, as each class moves into the catalogue.
   - The walks: notices compared by message id and values where they carry them.
   - Screenshot comparison of key pages in English, Arabic and phone width (#249), after the migration.
7. **The migration goes by defect class**, each class moved whole so its ratchet falls: document and party names;
   counts; dates; next-step leads; notices and e-mails; the rest. The Arabic of each class is checked against
   `ARABIC-TERMS.md` (the glossary) and goes to the owner for review as it lands.

## Not changing

Who may act, the page models, the walks' screen checks and the message catalogue the walks compare against stay as
they are; the catalogue changes where the words come from, not what the rules decide.

## Where it stands

- 15 November: the catalogue, its formatter and typed values, their contract tests and the ratchet; moved onto it,
  the "New dates" notice (kept as its message, drawn for its reader), the file's history and audit lines for moved
  dates, and the certificate validity, type-examination and signatures checks. 3,150 hand-composed sentences remain in
  the core (`docs/build/wording-baseline.json`).
- 15 November: counts (D656): every count from one catalogue message per noun, in each case Arabic needs; none built
  by hand.
- 15 November: notices (D657): every notice actions.ts sends is a catalogue message kept with its values (261); the
  ones that named a document by hand take it as a typed value. 261 are marked `moved` (their values still words made
  in code) and are rewritten with typed values class by class; 2,977 hand-composed sentences remain in the core.
- 15 November: next steps (D658): every whole sentence plan.ts says is a catalogue message (861), the ones that named
  a document by hand take it as a typed value; an old-against-new run over the walks showed no other change. 1,122
  messages are marked `moved`; 2,775 hand-composed sentences remain in the core.
- 16 November: history (D744): every line a file's history and a company's history get from actions.ts is a catalogue
  message (350 messages, 351 places). Its facts are typed values: a company by its id (as the one whose thing it is,
  "Bahar Ships'", or as an Arabic sentence's subject, its part on the file before its name), a document by its type
  as the file names it, a row's own label as a document's name, a date, a count; a choice (accepted or rejected,
  waived or not) is a key the message chooses by, Arabic agreeing with the document it names. The 184 that still take
  words made in code are marked `moved` (1,305 in all); 2,441 hand-composed sentences remain in the core.
- 16 November: notices' titles (D745): every title a notice gets from actions.ts is a catalogue message (57), the
  Arabic verb agreeing with the document it names by the message's own choice. 1,344 messages are marked `moved`;
  2,383 hand-composed sentences remain in the core.
- 16 November: notices' fragments (D746): the 51 notices that took pieces of a sentence built in code are each one
  message whose variants are its own choices, with typed values. 1,322 messages are marked `moved`; 2,320
  hand-composed sentences remain in the core.
- 16 November: notices' words (D747): 49 notice bodies and titles composed in actions.ts are catalogue messages
  passed to the notice as messages, drawn at read time; `msg` infers its id from its first argument only, so the
  catalogue can grow past what the compiler checks as one union. 1,355 messages are marked `moved`; 2,271
  hand-composed sentences remain in the core.
- 16 November: the banks' screens (D748): 175 catalogue messages from bank-words.ts. 1,499 messages are marked
  `moved`; 2,095 hand-composed sentences remain in the core.
- 16 November: ten word modules (D749): 362 catalogue messages from engine.ts, link-words.ts, file-words.ts,
  org-words.ts, goods-words.ts, ebl-words.ts, bank.ts, acts-words.ts, bills.ts and sheet-words.ts; a document they
  named by hand is a typed value where both languages say it as its name. A message that opens on a value, or on a
  small letter, is drawn as a part of a sentence (`fragment`), as the code wrote it. 1,778 messages are marked
  `moved`; 1,728 hand-composed sentences remain in the core.
- 16 November: the next steps (D750): plan.ts's 308 templates that held one value and no words are written as
  the value (they composed nothing), and 58 of its sentences are catalogue messages drawn in the step's language
  (`inLang`); a word that turns on a condition ("is" or "are", "Due" or "due") is a select in the message, and a
  space that joins a part to the next stays in the code that joins them. 1,816 messages are marked `moved`; 1,362
  hand-composed sentences remain in the core.
- 16 November: optional clauses (D751): a part of a sentence said only when a value is there ("Reference R-1, ",
  ", due 5 Oct") is a select in its message: a date or a code not given chooses `none` (an empty code now does, as an
  empty date did). 41 such parts of plan.ts's messages, made in code until now, are folded into their messages, and
  five more of its sentences moved. 1,815 messages are marked `moved`; 1,319 hand-composed sentences remain.
- 16 November: actions.ts's other sentences (D752): 124 catalogue messages (act.*), a lone company name passed as
  the name itself. Render tidies only a message's own spaces and the gaps at its values, never inside a value: a
  tariff line's ". . ." and "(sweet pepper) :" read as printed again (D749 had closed them up). 1,914 messages are
  marked `moved`; 1,205 hand-composed sentences remain.
- 16 November: 35 word modules (D753): 359 catalogue messages, from engine.ts to regulation/words.ts. law.ts stays
  as written: it loads before the catalogue does (msg.ts reaches it through parties.ts), so a message there would be
  read before it exists. A value's name in a message is no word of it ("{vessel}" names no place). 2,180 messages
  are marked `moved`; 873 hand-composed sentences remain.
- 16 November: what the converter skipped (D754): a two-way choice between two clauses is a select, an Arabic side
  written as a plain string is read as one, and the space or stop that joins a message to the words around it is kept
  by the code that joins them (`edged`), the catalogue holding none. 97 more messages across 62 files.
  regulation/antidumping.ts stays as written, as law.ts does (it loads before the catalogue). 2,247 messages are marked
  `moved`; 793 hand-composed sentences remain.
- 16 November: the files whose English spells out a body's initials (D755): agency.ts, conformity.ts, guide.ts and
  ending.ts run their sentences through spellOut ("PAI" reads "Public Authority for Industry (PAI)" the first time);
  their 36 catalogue messages go through it too (`spelled`), so they read as before. 2,281 messages are marked
  `moved`; 756 hand-composed sentences remain.
- 16 November: the sentences built in a step's language (D756): limits.ts whole, filing.ts and plan.ts in part, with
  six more of plan.ts's optional parts folded into their messages; 21 messages. request-message.ts waits: only the
  screens reach it, so the core tests can't show it unchanged. 2,295 messages are marked `moved`; 729 hand-composed
  sentences remain.
- 16 November: a company named with its part on the file (D757): 16 notices take the acting company as `{ org,
  role: true }`, its Arabic part read from the notice's file; the rules-change notice's lines are messages. A notice
  linked to a list rather than a file keeps its words: the part needs the file. 2,295 messages are marked `moved`; 711
  hand-composed sentences remain.
- 16 November: the checks' own sentences in engine.ts (D758): 19 messages; a transport document named inside a check's
  sentence now reads in lower case ("on the air waybill"). 2,295 messages are marked `moved`; 693 hand-composed
  sentences remain.
- 16 November: engine.ts's tariff, credit and origin sentences (D759): 14 messages, read as before. 2,295 messages are
  marked `moved`; 683 hand-composed sentences remain.
- 16 November: engine.ts's joined findings (D760): `said.items` and `said.itemsMore` say things one after another, the
  list joining them in the reader's language ("; " or "؛ "), so no check joins its findings by hand; nine summary lines
  are messages. 2,295 messages are marked `moved`; 676 hand-composed sentences remain.
- 16 November: bank-words.ts's own sentences (D761): 9 messages, read as before. 2,295 messages are marked `moved`; 664
  hand-composed sentences remain.
- 16 November: agency.ts's certificate findings (D762): 20 messages, spelled out as before. 2,295 messages are marked
  `moved`; 644 hand-composed sentences remain.
- 16 November: link-words.ts and file-words.ts (D763): 7 messages, read as before. 2,295 messages are marked `moved`;
  637 hand-composed sentences remain.
- 16 November: bank.ts's examination rows (D764): 12 messages, read as before; bank.ts no longer formats dates itself.
  2,295 messages are marked `moved`; 626 hand-composed sentences remain.
- 16 November: doc-words.ts and goods-words.ts (D765): 8 messages, read as before. 2,295 messages are marked `moved`;
  614 hand-composed sentences remain.
- 18 November: one sentence, one entry (D882): the catalogue held 99 sentences, the same words with the same kinds of
  value, under 243 keys; each is one entry now (3,185 entries to 3,053), a test holding it so. 55 more are the same
  sentence where one copy is passed a company, a date or a document itself and another the thing already in words
  (the plan's line and the bank's card both say "Present the documents to {bank}"): each folds as its calls pass the
  thing itself, and leaves the test's list (msg-catalogue.test.ts TO_FOLD) when it does; a new one fails.
